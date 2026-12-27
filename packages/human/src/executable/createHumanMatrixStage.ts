import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieFilmOptics, IAutoMovieFilmShading } from "@automovie/interface";
import { AutoMovieRenderSceneShadow } from "@automovie/render";
import * as THREE from "three";

import type { IHumanMatrixStage } from "./IHumanMatrixStage";
import type { IHumanCaptureStudio } from "./capture/portrait/IHumanCaptureStudio";

/**
 * Light one figure for every posed inspection and explicit comparison model.
 *
 * Sharing the lights, background and lens lets two subjects under one fixed
 * view differ in their surface alone. The figure's own frame faces +X, so the
 * stage turns it to face the camera's +Z.
 *
 * The lights are a daylight sky over a pale floor, a key over the camera's left
 * that casts the figure's shadow, a weak fill and two lamps behind the figure. Those cast
 * shadows too, so that they light only what they reach and not the flank of the nose through
 * the head. The filter of the shadows is the soft one, under which light comes through an
 * ear and the wing of the nose.
 * Their sum passes display white on a pale surface, so the response keeps unit
 * exposure and compresses highlights instead of clipping them. The light of the sky and
 * the floor is held back in the hollows of the figure as it stands, so no colour of the
 * figure has to hold that shade.
 *
 * A picture of the form alone keeps the sky and the floor and has one other lamp. It goes with
 * the camera that draws the picture, stands above it in the middle and casts no shadow. So the two halves of a face
 * shade alike in the front view, no edge of a shadow looks like a dent, and a brow, a lip or a jaw still shades.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the lights of its studio and
 *   their daylight mood
 * @reference [Khronos tone mapping](https://github.com/KhronosGroup/ToneMapping): the PBR
 *   Neutral tone mapper
 * @param name Name of the figure's root.
 * @param object The figure in its own frame.
 */
export function createHumanMatrixStage(
  name: string,
  object: THREE.Object3D,
  { studio, form = false }: {
    /** Shared light bounds and clip range for comparing different figures. */
    readonly studio?: IHumanCaptureStudio | undefined;

    /** Whether the pictures show the form alone, without the finish of a person. */
    readonly form?: boolean;
  } = {},
): IHumanMatrixStage {
  const root: THREE.Group = new THREE.Group();
  root.name = name;
  root.rotation.y = -Math.PI / 2;
  root.add(object);

  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef1f5);
  scene.add(new THREE.HemisphereLight(0xfffcff, 0xffede8, 1.75), root);
  AutoMovieRenderSceneShadow.applyParticipation(root);

  root.updateMatrixWorld(true);
  let centre: THREE.Vector3;
  let size: number;
  if (studio) {
    centre = studio.centre;
    size = 2 * studio.radius;
  } else {
    const box: THREE.Box3 = new THREE.Box3().setFromObject(root);
    centre = box.getCenter(new THREE.Vector3());
    size = box.getSize(new THREE.Vector3()).length();
  }
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    35,
    1,
    0.05,
    size * 10,
  );
  if (form) {
    const lamp: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, FORM_LAMP);
    scene.add(lamp, lamp.target);
    // An inspection draws through a camera of its own, so the lamp takes its place from the one that draws. The callback runs before the lights are read.
    scene.onBeforeRender = (_renderer, _scene, view): void => {
      lamp.position
        .set(0, AutoMovieGeometryMath.sin(FORM_RISE), AutoMovieGeometryMath.cos(FORM_RISE))
        .applyMatrix4(view.matrixWorld);
      lamp.target.position.setFromMatrixPosition(view.matrixWorld);
      lamp.updateMatrixWorld();
      lamp.target.updateMatrixWorld();
    };
  }
  const lamps: readonly THREE.DirectionalLight[] = (form ? [] : LAMPS).map(([color, intensity, x, y, z]: (typeof LAMPS)[number]): THREE.DirectionalLight => {
    const lamp: THREE.DirectionalLight = new THREE.DirectionalLight(color, intensity);
    lamp.target.position.copy(centre);
    lamp.position.set(x, y, z).normalize().multiplyScalar(LAMP * size / 2).add(centre);
    scene.add(lamp, lamp.target);
    return lamp;
  });
  const light = (radius: number): void =>
    lamps.forEach((lamp: THREE.DirectionalLight, i: number): void => {
      const shade: number = LAMPS[i]![5];
      if (shade > 0) castShadow(lamp, centre, radius, shade);
    });
  light(size / 2);
  return {
    root,
    scene,
    camera,
    centre,
    size,
    light,
    response: {
      optics: (): IAutoMovieFilmOptics => ({
        // The response divides light by 1.2 × 2^EV100, so this EV keeps it.
        ev100: -AutoMovieGeometryMath.log(1.2) / Math.LN2,
        toneMapping: "neutral",
      }),
      shading: (): IAutoMovieFilmShading => ({ occlusion: { radius: HOLLOW } }),
      beforeDraw: (renderer: THREE.WebGLRenderer): void => {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = AutoMovieRenderSceneShadow.prepareFilter("soft");
      },
    },
  };
}

/** ESTIMATE: breadth of the widest hollows of a face, an eye socket and the shell of an ear, metres. */
const HOLLOW: number = 0.04;

/** Own: brightness of the one lamp of a form picture, that of the key. */
const FORM_LAMP: number = 2.3;

/** ESTIMATE: height of that lamp over the way of the camera, 40 degrees, radians. */
const FORM_RISE: number = 40 * Math.PI / 180;

/** Distance of a lamp from the figure's centre, in radii of the figure. Its light is parallel, so only its shadow needs it. */
const LAMP: number = 3;

/** Texels on each side of the shadow map. */
const TEXELS: number = 2048;

/**
 * Let a lamp cast the shadow of whatever lies in a sphere.
 *
 * The biases are the source's, in texels of the map and in shares of its depth, so
 * a small person has as fine a shadow as a tall one.
 */
function castShadow(lamp: THREE.DirectionalLight, centre: THREE.Vector3, radius: number, shade: number): void {
  const shadow: THREE.DirectionalLightShadow = lamp.shadow;
  lamp.castShadow = true;
  lamp.position.sub(centre).setLength(LAMP * radius).add(centre);
  Object.assign(shadow.camera, {
    left: -radius,
    right: radius,
    bottom: -radius,
    top: radius,
    near: (LAMP - 1) * radius,
    far: (LAMP + 1) * radius,
  });
  shadow.camera.updateProjectionMatrix();
  shadow.mapSize.set(TEXELS, TEXELS);
  shadow.normalBias = 1.426 * 2 * radius / TEXELS;
  shadow.bias = -0.83 / TEXELS;
  shadow.intensity = shade;
}

/**
 * Key, fill, edge and back lamp: colour, intensity, direction toward the lamp and the share of
 * its light that its shadow takes. The two behind the figure are ours to shade; the fill has none.
 */
const LAMPS: readonly (readonly [number, number, number, number, number, number])[] = [
  [0xfff1e8, 2.3, -2.45, 3.2, 3.25, 0.76],
  [0xe3f1ff, 0.38, 3.4, 0.9, 2.85, 0],
  [0xfff6fa, 2.2, 2.2, 1.4, -3.3, 1],
  [0xf1f3ff, 1.1, -2, 2, -2.9, 1],
];
