import * as THREE from "three";

import type { IHumanMatrixStage } from "./IHumanMatrixStage";

/**
 * Light one figure for every posed inspection and explicit comparison model.
 *
 * Sharing the lights, background and lens lets two subjects under one fixed
 * view differ in their surface alone. The figure's own frame faces +X, so the
 * stage turns it to face the camera's +Z.
 *
 * @param name Name of the figure's root.
 * @param object The figure in its own frame.
 */
export function createHumanMatrixStage(
  name: string,
  object: THREE.Object3D,
): IHumanMatrixStage {
  const root: THREE.Group = new THREE.Group();
  root.name = name;
  root.rotation.y = -Math.PI / 2;
  root.add(object);

  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef1f5);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key: THREE.DirectionalLight = new THREE.DirectionalLight(
    0xffffff,
    1.65,
  );
  key.position.set(1.5, 3, 2.5);
  const rearFill: THREE.DirectionalLight = new THREE.DirectionalLight(
    0xffffff,
    1.25,
  );
  rearFill.position.set(-1.5, 2.5, -2.5);
  scene.add(key, key.target, rearFill, rearFill.target, root);

  root.updateMatrixWorld(true);
  const box: THREE.Box3 = new THREE.Box3().setFromObject(root);
  const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
  const size: number = box.getSize(new THREE.Vector3()).length();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    35,
    1,
    0.05,
    size * 10,
  );
  return { root, scene, camera, centre, size };
}
