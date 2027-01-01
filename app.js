import { initializeApp } from "https://gstatic.com";
import { getDatabase, ref, push, remove, set, get } from "https://gstatic.com";

const firebaseConfig = {
  apiKey: "AIzaSyCOM119X537puLBGLf4svbnTiOSDKmY08w",
  authDomain: "https://firebaseapp.com",
  databaseURL: "https://firebaseio.com",
  projectId: "gen-lang-client-0228399095",
  storageBucket: "gen-lang-client-0228399095.firebasestorage.app",
  messagingSenderId: "581000155633",
  appId: "1:581000155633:web:fd1132d2f0d6b78983b450"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

let peer, localStream, currentCall, timerInterval, myQueueRef;
let isMuted = false;

window.startSearch = async function() {
    const lang = document.getElementById("language").value;
    try {
        localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
        alert("يرجى السماح للمتصفح باستخدام الميكروفون!");
        return;
    }

    document.getElementById("home-screen").classList.add("hidden");
    document.getElementById("waiting-screen").classList.remove("hidden");
    document.getElementById("wait-lang").innerText = "اللغة المختارة: " + lang;

    peer = new Peer();
    peer.on("open", async (myPeerId) => {
        const queueRef = ref(db, "queue/" + lang);
        const snapshot = await get(queueRef);

        if (snapshot.exists()) {
            const users = snapshot.val();
            const partnerKey = Object.keys(users)[0];
            const partnerPeerId = users[partnerKey].peerId;

            await remove(ref(db, `queue/${lang}/${partnerKey}`));
            const call = peer.call(partnerPeerId, localStream);
            setupCall(call);
        } else {
            myQueueRef = push(queueRef);
            await set(myQueueRef, { peerId: myPeerId, time: Date.now() });

            peer.on("call", (incomingCall) => {
                incomingCall.answer(localStream);
                setupCall(incomingCall);
            });
        }
    });
};

function setupCall(call) {
    currentCall = call;
    document.getElementById("waiting-screen").classList.add("hidden");
    document.getElementById("call-screen").classList.remove("hidden");

    call.on("stream", (remoteStream) => {
        document.getElementById("remote-audio").srcObject = remoteStream;
    });

    call.on("close", () => resetApp());
    startTimer(20 * 60);
}

function startTimer(seconds) {
    let remaining = seconds;
    timerInterval = setInterval(() => {
        remaining--;
        const mins = Math.floor(remaining / 60).toString().padStart(2, "0");
        const secs = (remaining % 60).toString().padStart(2, "0");
        document.getElementById("timer").innerText = `${mins}:${secs}`;

        if (remaining <= 0) {
            alert("انتهت الـ 20 دقيقة! شكراً لمحادثتك.");
            endCall();
        }
    }, 1000);
}

window.toggleMute = function() {
    isMuted = !isMuted;
    localStream.getAudioTracks()[0].enabled = !isMuted;
    document.getElementById("mute-btn").innerText = isMuted ? "تشغيل الصوت (Unmute)" : "كتم الصوت (Mute)";
};

window.cancelSearch = async function() {
    if (myQueueRef) await remove(myQueueRef);
    resetApp();
};

window.endCall = function() {
    if (currentCall) currentCall.close();
    resetApp();
};

function resetApp() {
    clearInterval(timerInterval);
    if (localStream) localStream.getTracks().forEach(t => t.stop());
    if (peer) peer.destroy();
    document.getElementById("timer").innerText = "20:00";
    document.getElementById("call-screen").classList.add("hidden");
    document.getElementById("waiting-screen").classList.add("hidden");
    document.getElementById("home-screen").classList.remove("hidden");
}
