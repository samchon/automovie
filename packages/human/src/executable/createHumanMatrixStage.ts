import type { IAutoMovieFilmOptics, IAutoMovieFilmShading } from "@automovie/interface";
import { AutoMovieRenderSceneShadow } from "@automovie/render";
import * as THREE from "three";

import type { IHumanMatrixStage } from "./IHumanMatrixStage";

/**
 * Light one figure for every posed inspection and explicit comparison model.
 *
 * Sharing the lights, background and lens lets two subjects under one fixed
 * view differ in their surface alone. The figure's own frame faces +X, so the
 * stage turns it to face the camera's +Z.
 *
 * The lights are a daylight sky over a pale floor, a key over the camera's left
 * that casts the figure's shadow, a weak fill and two lamps behind the figure.
 * Their sum passes display white on a pale surface, so the response keeps unit
 * exposure and compresses highlights instead of clipping them. The light of the sky and
 * the floor is held back in the hollows of the figure as it stands, so no colour of the
 * figure has to hold that shade.
 *
 * @reference Humanoit, src/studio/rig-light.js at ab8ca9cf (MIT), makeLight and the daylight mood; https://github.com/azakhary/humanoit
 * @reference Khronos PBR Neutral Tone Mapper; https://github.com/KhronosGroup/ToneMapping/tree/main/PBR_Neutral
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
  LAMPS.forEach(([color, intensity, x, y, z]: (typeof LAMPS)[number], index: number): void => {
    const lamp: THREE.DirectionalLight = new THREE.DirectionalLight(color, intensity);
    lamp.target.position.set(0, 1, 0);
    lamp.position.set(x, y, z).add(lamp.target.position);
    scene.add(lamp, lamp.target);
    if (index === 0) castKeyShadow(lamp);
  });
  AutoMovieRenderSceneShadow.applyParticipation(root);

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
  return {
    root,
    scene,
    camera,
    centre,
    size,
    response: {
      optics: (): IAutoMovieFilmOptics => ({
        // The response divides light by 1.2 × 2^EV100, so this EV keeps it.
        ev100: -Math.log2(1.2),
        toneMapping: "neutral",
      }),
      shading: (): IAutoMovieFilmShading => ({ occlusion: { radius: HOLLOW } }),
      beforeDraw: (renderer: THREE.WebGLRenderer): void => {
        renderer.shadowMap.enabled = true;
      },
    },
  };
}

/** ESTIMATE: breadth of the widest hollows of a face, an eye socket and the shell of an ear, metres. */
const HOLLOW: number = 0.04;

/** Give the key lamp the source's shadow frustum, map, bias and strength. */
function castKeyShadow(lamp: THREE.DirectionalLight): void {
  const shadow: THREE.DirectionalLightShadow = lamp.shadow;
  lamp.castShadow = true;
  Object.assign(shadow.camera, {
    left: -1.4,
    right: 1.4,
    bottom: -1.45,
    top: 1.45,
    near: 0.1,
    far: 10,
  });
  shadow.camera.updateProjectionMatrix();
  shadow.mapSize.set(2048, 2048);
  shadow.normalBias = 0.00195;
  shadow.bias = -0.000115;
  shadow.intensity = 0.76;
}

/** Key, fill, edge and back lamp: colour, intensity and direction, metres. */
const LAMPS: readonly (readonly [number, number, number, number, number])[] = [
  [0xfff1e8, 2.3, -2.45, 3.2, 3.25],
  [0xe3f1ff, 0.38, 3.4, 0.9, 2.85],
  [0xfff6fa, 2.2, 2.2, 1.4, -3.3],
  [0xf1f3ff, 1.1, -2, 2, -2.9],
];
