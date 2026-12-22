import * as THREE from "three";

import type { IHumanMatrixStage } from "./IHumanMatrixStage";

/**
 * Light one figure for every posed inspection and explicit comparison model.
 *
 * Sharing the lights, background and lens lets two subjects under one fixed
 * view differ in their surface alone. The figure's own frame faces +X, so the
 * stage turns it to face the camera's +Z.
 *
 * The lights are the `daylight` mood and the lamp places of `makeLight` in
 * Humanoit's src/studio/rig-light.js at ab8ca9cf (MIT): a sky over a pale floor,
 * a key over the camera's left, a weak fill and two lamps behind the figure.
 * Each lamp aims from the source's place toward its target.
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
  scene.add(new THREE.HemisphereLight(0xfffcff, 0xffede8, 1.75), root);
  for (const [color, intensity, x, y, z] of LAMPS) {
    const lamp: THREE.DirectionalLight = new THREE.DirectionalLight(color, intensity);
    lamp.position.set(x, y, z);
    scene.add(lamp, lamp.target);
  }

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

/** Key, fill, edge and back lamp: colour, intensity and direction, metres. */
const LAMPS: readonly (readonly [number, number, number, number, number])[] = [
  [0xfff1e8, 2.3, -2.45, 3.2, 3.25],
  [0xe3f1ff, 0.38, 3.4, 0.9, 2.85],
  [0xfff6fa, 2.2, 2.2, 1.4, -3.3],
  [0xf1f3ff, 1.1, -2, 2, -2.9],
];
