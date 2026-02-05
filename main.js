import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.158/build/three.module.js";

/* ---------- THREE SETUP ---------- */
const scene = new THREE.Scene();
const camera3D = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 1000);
camera3D.position.z = 6;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(devicePixelRatio);
document.body.appendChild(renderer.domElement);

/* ---------- PARTICLES ---------- */
const COUNT = 5000;
const positions = new Float32Array(COUNT * 3);

for (let i = 0; i < COUNT * 3; i++) {
  positions[i] = (Math.random() - 0.5) * 6;
}

const geometry = new THREE.BufferGeometry();
geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

const material = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.05
});

const particles = new THREE.Points(geometry, material);
scene.add(particles);

/* ---------- HAND VARIABLES ---------- */
let handX = 0;
let handY = 0;
let pinch = 1;

/* ---------- MEDIAPIPE ---------- */
const video = document.getElementById("video");

const hands = new Hands({
  locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
  maxNumHands: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7
});

hands.onResults(results => {
  if (results.multiHandLandmarks.length > 0) {
    const lm = results.multiHandLandmarks[0];

    handX = (lm[9].x - 0.5) * 6;
    handY = -(lm[9].y - 0.5) * 6;

    const dx = lm[4].x - lm[8].x;
    const dy = lm[4].y - lm[8].y;
    pinch = Math.sqrt(dx * dx + dy * dy);
  }
});

const cam = new Camera(video, {
  onFrame: async () => {
    await hands.send({ image: video });
  },
  width: 640,
  height: 480
});

cam.start();

/* ---------- ANIMATION ---------- */
function animate() {
  requestAnimationFrame(animate);

  for (let i = 0; i < COUNT; i++) {
    const i3 = i * 3;

    const dx = handX - positions[i3];
    const dy = handY - positions[i3 + 1];
    const dist = Math.sqrt(dx * dx + dy * dy) + 0.001;

    const force = pinch < 0.05 ? 0.06 : -0.04;

    positions[i3] += (dx / dist) * force;
    positions[i3 + 1] += (dy / dist) * force;
  }

  geometry.attributes.position.needsUpdate = true;
  renderer.render(scene, camera3D);
}

animate();

/* ---------- RESIZE ---------- */
addEventListener("resize", () => {
  camera3D.aspect = innerWidth / innerHeight;
  camera3D.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});