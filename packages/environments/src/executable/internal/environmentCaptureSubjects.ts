import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
} from "@automovie/interface";
import {
  AutoMovieRenderSceneLayout,
  AutoMovieRenderSceneShadow,
  AutoMovieRenderThreeKind,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderDrawSubject,
} from "@automovie/render";
import * as THREE from "three";

import { AutoMovieEnvironmentFeature, AutoMovieEnvironmentLayout } from "../../index";
import { CAPTURE_HOUSE } from "./CAPTURE_HOUSE";
import { ENVIRONMENT_LAND_RECIPES } from "./ENVIRONMENT_LAND_RECIPES";
import type { IEnvironmentCaptureFault } from "./capture-subjects/IEnvironmentCaptureFault";
import { reportFault } from "./capture-subjects/reportFault";
import { takeDrawn } from "./capture-subjects/takeDrawn";

/**
 * The compiled places that the capture module draws.
 *
 * `environment-house` is a house of two storeys on its ground with a flight, open
 * and closed doors, windows and furnished rooms. `environment-passages` is a
 * bridge, a ramp and a flight between the openings of two buildings.
 * `ENVIRONMENT_LAND_RECIPES` adds the ground, a lift and a ride. Every staged
 * piece is drawn by its node below `set`, so hiding the ceilings opens a room from
 * above.
 *
 * @param report Takes all findings on a place when it is drawn; the console, by
 *   the severity of the finding, when absent.
 * @param places The places by name; those above when absent.
 */
export function environmentCaptureSubjects(
  report: (faults: readonly IEnvironmentCaptureFault[]) => void = reportFault,
  places: Readonly<Record<string, IAutoMovieEnvironmentDeclaration>> = {
    "environment-house": CAPTURE_HOUSE,
    "environment-passages": PASSAGES,
    ...ENVIRONMENT_LAND_RECIPES,
  },
): Readonly<
  Record<string, IAutoMovieRenderDrawSubject>
> {
  return Object.fromEntries(
    Object.entries(places).map(([name, place]) => [name, draw(name, place, report)]),
  );
}

function draw(
  name: string,
  declaration: IAutoMovieEnvironmentDeclaration,
  report: (faults: readonly IEnvironmentCaptureFault[]) => void,
): IAutoMovieRenderDrawSubject {
  return {
    create: async (): Promise<IAutoMovieRenderDrawScene> => {
      const compiler: AutoMovieCompiler = new AutoMovieCompiler();
      const faults: IEnvironmentCaptureFault[] = [];
      try {
        const environment = takeDrawn(name, compiler.environment.compile(declaration), faults);
        const pieces = takeDrawn(name, compiler.environment.display(environment), faults);
        report(faults);
        return build(environment, pieces);
      } finally {
        compiler.close();
      }
    },
  };
}


/** The models of an environment as the compiler hands them out to be drawn. */
type IPieces = Extract<
  ReturnType<AutoMovieCompiler["environment"]["display"]>,
  { success: true }
>["value"];

/** Draw every staged piece under one sun with shadows. */
function build(
  environment: IAutoMovieCompiledEnvironment,
  pieces: IPieces,
): IAutoMovieRenderDrawScene {
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe8f0);
  const set: THREE.Group = new THREE.Group();
  set.name = "set";
  scene.add(set);
  for (const { placement, model } of pieces) {
    const occurrence = environment.placements.find(({ id }) => id === placement);
    if (occurrence === undefined)
      throw new Error(`Missing display placement ${placement}`);
    const { position, rotation } = occurrence.frame;
    const { object } = AutoMovieRenderSceneLayout.buildModel(model);
    object.name = placement;
    object.position.set(position.x, position.y, position.z);
    object.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    set.add(object);
  }
  set.updateMatrixWorld(true);

  const bounds: THREE.Box3 = new THREE.Box3().setFromObject(set);
  const center: THREE.Vector3 = bounds.getCenter(new THREE.Vector3());
  const reach: number = bounds.getSize(new THREE.Vector3()).length();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8b0a4, 1.6));
  const sun: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.copy(center).add(new THREE.Vector3(0.5, 1, 0.7).multiplyScalar(reach));
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, {
    left: -reach / 2,
    right: reach / 2,
    bottom: -reach / 2,
    top: reach / 2,
    near: 0.1,
    far: 3 * reach,
  });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  AutoMovieRenderSceneShadow.applyParticipation(scene);

  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    35,
    WIDTH / HEIGHT,
    0.05,
    10 * reach,
  );
  camera.position
    .copy(center)
    .add(new THREE.Vector3(0.7, 0.6, 1).normalize().multiplyScalar(1.4 * reach));
  camera.lookAt(center);
  camera.updateMatrixWorld(true);
  return {
    scene,
    camera,
    durationSeconds: 1 / FPS,
    fps: FPS,
    width: WIDTH,
    height: HEIGHT,
    beforeDraw: (renderer: THREE.WebGLRenderer): void => {
      renderer.shadowMap.enabled = true;
    },
    seek: async (): Promise<void> => {},
    dispose: (): void => {
      sun.dispose();
      set.traverse((object: THREE.Object3D): void => {
        if (!AutoMovieRenderThreeKind.isMesh(object)) return;
        object.geometry.dispose();
        for (const material of [object.material].flat()) material.dispose();
      });
    },
  };
}

/** Picture size, pixels. */
const WIDTH: number = 1280;

/** See `WIDTH`. */
const HEIGHT: number = 960;

/** Frames per second of the still's one frame. */
const FPS: number = 30;

/**
 * A room of 3 by 3 m with its floor at `y`, whose opening `room/gate` lies at `z`
 * and faces the way that `side` states.
 */
function gatehouse(
  id: string,
  x: number,
  y: number,
  z: number,
  side: 1 | -1,
): IAutoMovieEnvironmentEntry {
  return {
    id,
    place: { offset: { x, y, z } },
    type: "place", content: AutoMovieEnvironmentLayout.building(
        {
          color: "#c1b7a5",
          wallThickness: 0.15,
          slabThickness: 0.18,
          levels: [
            {
              id: "room",
              height: 2.8,
              rooms: {
                inside: {
                  type: "rectangle",
                  value: { x: -1.5, z: side === 1 ? -3 : 0, width: 3, depth: 3 },
                },
              },
              openings: [
                {
                  id: "gate",
                  kind: "passage",
                  between: { from: "inside", to: null },
                  edge: { from: { x: -1.5, z: 0 }, to: { x: 1.5, z: 0 } },
                  offset: 0,
                  width: 1.6,
                  height: 2.2,
                },
              ],
            },
          ],
        },
      ),
  };
}

const PASSAGES: IAutoMovieEnvironmentDeclaration = {
  type: "environment",
  id: "spans",
  seed: 5,
  entries: [
    gatehouse("bridge-from", 0, 2, 0, 1),
    gatehouse("bridge-to", 0, 2, 5, -1),
    {
      id: "bridge",
      type: "connect", content: AutoMovieEnvironmentFeature.passage({
        form: { type: "bridge", thickness: 0.18 },
        from: ["bridge-from", "room", "gate"],
        to: ["bridge-to", "room", "gate"],
        width: 1.5,
        color: "#aaa398",
      }),
    },
    gatehouse("ramp-from", 5, 0, 0, 1),
    gatehouse("ramp-to", 5, 0.8, 8, -1),
    {
      id: "ramp",
      type: "connect", content: AutoMovieEnvironmentFeature.passage({
        form: { type: "ramp", thickness: 0.18 },
        from: ["ramp-from", "room", "gate"],
        to: ["ramp-to", "room", "gate"],
        width: 1.5,
        color: "#aaa398",
      }),
    },
    gatehouse("stairs-from", 10, 0, 0, 1),
    gatehouse("stairs-to", 10, 2, 3.6, -1),
    {
      id: "stairs",
      type: "connect", content: AutoMovieEnvironmentFeature.passage({
        form: { type: "stairs", steps: { count: 12 } },
        from: ["stairs-from", "room", "gate"],
        to: ["stairs-to", "room", "gate"],
        width: 1.5,
        color: "#aaa398",
      }),
    },
  ],
};
