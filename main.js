import * as THREE from 'three';
import './style.css';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc8e8);
scene.fog = new THREE.Fog(0x9bc8e8, 65, 230);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 19, 34);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdaf0ff, 0x61754d, 2.0));
const sun = new THREE.DirectionalLight(0xffedcf, 3.0);
sun.position.set(-45, 75, 35);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -90; sun.shadow.camera.right = 90;
sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90;
scene.add(sun);

// Rolling terrain generated from layered waves.
function heightAt(x, z) {
  return Math.sin(x * 0.045) * 2.2 + Math.cos(z * 0.052) * 1.8
       + Math.sin((x + z) * 0.025) * 2.8
       + Math.cos(Math.hypot(x + 28, z - 18) * 0.055) * 1.4;
}
const terrainGeo = new THREE.PlaneGeometry(220, 220, 150, 150);
terrainGeo.rotateX(-Math.PI / 2);
const pos = terrainGeo.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i);
  pos.setY(i, heightAt(x, z));
}
terrainGeo.computeVertexNormals();
const terrain = new THREE.Mesh(terrainGeo, new THREE.MeshStandardMaterial({
  color: 0x6eaa62, roughness: 1, metalness: 0
}));
terrain.receiveShadow = true;
scene.add(terrain);

// A winding blue river in the valley.
const riverPoints = [];
for (let i = 0; i <= 100; i++) {
  const z = -85 + i * 1.7;
  const x = 13 + Math.sin(i * 0.095) * 8;
  riverPoints.push(new THREE.Vector3(x, heightAt(x, z) + 0.16, z));
}
const riverCurve = new THREE.CatmullRomCurve3(riverPoints);
const riverGeo = new THREE.BufferGeometry().setFromPoints(riverCurve.getPoints(260));
const river = new THREE.Mesh(riverGeo, new THREE.MeshStandardMaterial({
  color: 0x55b9dc, emissive: 0x0c3040, emissiveIntensity: 0.18,
  roughness: 0.22, metalness: 0.12
}));
river.scale.set(2.8, 1, 1);
river.position.y = 0.05;
scene.add(river);

// Stylized low-poly trees.
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x765039, roughness: 1 });
const leafMats = [0x2f784b, 0x438c50, 0x5a9d55].map(c =>
  new THREE.MeshStandardMaterial({ color: c, roughness: 1 })
);
function makeTree(x, z, scale = 1) {
  const y = heightAt(x, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.22*scale,.34*scale,2.5*scale,7), trunkMat);
  trunk.position.set(x, y + 1.25*scale, z); trunk.castShadow = true; scene.add(trunk);
  for (let j = 0; j < 3; j++) {
    const crown = new THREE.Mesh(new THREE.ConeGeometry((1.65-j*.22)*scale, 2.5*scale, 7), leafMats[(j + Math.floor(Math.abs(x+z)))%3]);
    crown.position.set(x, y + (3.0+j*1.05)*scale, z);
    crown.castShadow = true; scene.add(crown);
  }
}
for (let i = 0; i < 115; i++) {
  const a = i * 2.399, r = 27 + (i % 11) * 3.1;
  const x = Math.cos(a) * r - 28, z = Math.sin(a) * r + 8;
  if (Math.abs(x - 13) > 12) makeTree(x, z, .75 + (i % 4)*.12);
}
for (let i = 0; i < 65; i++) {
  const a = i * 2.399, r = 62 + (i % 9) * 4;
  makeTree(Math.cos(a)*r, Math.sin(a)*r, .8 + (i%3)*.18);
}

// Distant mountains.
const mountainMat = new THREE.MeshStandardMaterial({ color: 0x718e9b, roughness: 1 });
for (let i = 0; i < 18; i++) {
  const a = i / 18 * Math.PI * 2;
  const r = 112;
  const h = 24 + (i % 5) * 7;
  const mountain = new THREE.Mesh(new THREE.ConeGeometry(13 + (i%3)*4, h, 6), mountainMat);
  mountain.position.set(Math.cos(a)*r, h/2 - 1, Math.sin(a)*r);
  mountain.rotation.y = a;
  scene.add(mountain);
}

// Small ruined watchtower landmark.
const stone = new THREE.MeshStandardMaterial({ color: 0x9b998c, roughness: 1 });
const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.8, 10, 8, 1, true), stone);
tower.position.set(-34, heightAt(-34,-12)+5, -12);
tower.castShadow = true; scene.add(tower);
const cap = new THREE.Mesh(new THREE.ConeGeometry(4.2, 3.4, 8), new THREE.MeshStandardMaterial({ color: 0x526c79 }));
cap.position.set(-34, heightAt(-34,-12)+11.5, -12); scene.add(cap);

// Simple orbit camera controls.
let dragging = false, lastX = 0, lastY = 0;
let yaw = 0, pitch = 0.28, distance = 43;
renderer.domElement.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointerup', () => dragging = false);
renderer.domElement.addEventListener('pointermove', e => {
  if (!dragging) return;
  yaw -= (e.clientX-lastX)*0.005;
  pitch = THREE.MathUtils.clamp(pitch + (e.clientY-lastY)*0.004, -0.1, 0.9);
  lastX=e.clientX; lastY=e.clientY;
});
renderer.domElement.addEventListener('wheel', e => {
  distance = THREE.MathUtils.clamp(distance + e.deltaY*0.035, 19, 85);
}, { passive: true });

const target = new THREE.Vector3(0, 3, 0);
function animate() {
  requestAnimationFrame(animate);
  const horizontal = Math.cos(pitch) * distance;
  camera.position.set(
    target.x + Math.sin(yaw)*horizontal,
    target.y + Math.sin(pitch)*distance,
    target.z + Math.cos(yaw)*horizontal
  );
  camera.lookAt(target);
  renderer.render(scene, camera);
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
