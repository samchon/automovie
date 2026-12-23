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

import { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { FURNITURE_INPUTS } from "../cases/internal/FURNITURE_INPUTS";
import { ENVIRONMENT_LAND_RECIPES } from "./ENVIRONMENT_LAND_RECIPES";

/**
 * The compiled places that the capture module draws.
 *
 * `environment-house` is a house of two storeys on its ground with a flight, open
 * and closed doors, windows and furnished rooms. `environment-passages` is a
 * bridge, a ramp and a flight between the openings of two buildings.
 * `ENVIRONMENT_LAND_RECIPES` adds the ground, a lift and a ride. Every staged
 * piece is drawn by its node below `set`, so hiding the ceilings opens a room from
 * above.
 */
export function environmentCaptureSubjects(): Readonly<
  Record<string, IAutoMovieRenderDrawSubject>
> {
  return {
    "environment-house": draw(HOUSE),
    "environment-passages": draw(PASSAGES),
    ...Object.fromEntries(
      Object.entries(ENVIRONMENT_LAND_RECIPES).map(([name, recipe]) => [
        name,
        draw(recipe),
      ]),
    ),
  };
}

function draw(
  declaration: IAutoMovieEnvironmentDeclaration,
): IAutoMovieRenderDrawSubject {
  return {
    create: async (): Promise<IAutoMovieRenderDrawScene> => {
      const compiler: AutoMovieCompiler = new AutoMovieCompiler();
      try {
        return build(compiler, requireArchetypeFixture(compiler.environment.compile(declaration)));
      } finally {
        compiler.close();
      }
    },
  };
}


/** Draw every staged piece under one sun with shadows. */
function build(compiler: AutoMovieCompiler, environment: IAutoMovieCompiledEnvironment): IAutoMovieRenderDrawScene {
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe8f0);
  const set: THREE.Group = new THREE.Group();
  set.name = "set";
  scene.add(set);
  for (const { placement, model } of requireArchetypeFixture(
    compiler.environment.display(environment),
  )) {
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

/** The plans of both storeys, metres. */
const PLANS = {
  hall: { type: "rectangle", value: { x: 0, z: 0, width: 4, depth: 9 } },
  front: { type: "rectangle", value: { x: 4, z: 0, width: 6, depth: 5 } },
  back: { type: "rectangle", value: { x: 4, z: 5, width: 6, depth: 4 } },
} as const;

/** A window of 1.4 by 1.3 m in a stretch of an outer wall. */
function window(
  id: string,
  room: string,
  from: { readonly x: number; readonly z: number },
  to: { readonly x: number; readonly z: number },
): AutoMovieArchetypeEnvironment.IBuildingWindowOpening {
  return {
    id,
    kind: "window",
    between: { from: room, to: null },
    edge: { from, to },
    offset: 0,
    width: 1.4,
    height: 1.3,
    sill: 0.9,
  };
}

const HOUSE: IAutoMovieEnvironmentDeclaration = {
  type: "environment", location: { file: "src/executable/internal/environmentCaptureSubjects.ts", line: 179, column: 3 },
  id: "site",
  seed: 5,
  entries: [
    {
      id: "land",
      place: { offset: { x: -5, y: 0, z: -5 } },
      // The ground is open under the house, up to the outer faces of its walls.
      type: "place", location: { file: "src/executable/internal/environmentCaptureSubjects.ts", line: 187, column: 7 }, content:
        AutoMovieArchetypeEnvironment.terrain({
          width: 20,
          depth: 20,
          tolerance: 0.01,
          relief: { type: "plane" },
          finish: { color: "#85846a" },
          pads: [
            {
              id: "house",
              area: {
                type: "outline",
                outline: {
                  type: "polygon",
                  vertices: [
                    { x: 4.925, z: 4.925 },
                    { x: 15.075, z: 4.925 },
                    { x: 15.075, z: 14.075 },
                    { x: 4.925, z: 14.075 },
                  ],
                },
              },
              height: { type: "local", height: 0 },
              grade: {
                shoulder: 1,
                cut: AutoMovieArchetypeEnvironment.GRADED_SLOPE,
                fill: AutoMovieArchetypeEnvironment.GRADED_SLOPE,
              },
              open: true,
            },
          ],
        }),
    },
    {
      id: "house",
      type: "place", location: { file: "src/executable/internal/environmentCaptureSubjects.ts", line: 210, column: 7 }, content: AutoMovieArchetypeEnvironment.building({ file: "src/executable/internal/environmentCaptureSubjects.ts", line: 209, column: 130 },
          {
            type: "levels",
            color: "#c1b7a5",
            wallThickness: 0.15,
            slabThickness: 0.18,
            levels: [
              {
                id: "ground",
                height: 2.8,
                rooms: {
                  hall: PLANS.hall,
                  living: PLANS.front,
                  kitchen: PLANS.back,
                },
                openings: [
                  {
                    id: "entrance",
                    kind: "door",
                    door: { hinge: "right", hardware: "lever" },
                    between: { from: "hall", to: null },
                    edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
                    offset: -0.8,
                    open: 70,
                  },
                  {
                    id: "arch",
                    kind: "passage",
                    between: { from: "hall", to: "living" },
                    // Clear of the bookcase in the middle of the wall.
                    offset: -1.6,
                    width: 1.4,
                    height: 2.2,
                  },
                  {
                    id: "service",
                    kind: "door",
                    door: { hinge: "right", hardware: "lever" },
                    between: { from: "hall", to: "kitchen" },
                    offset: 0,
                    open: 90,
                  },
                  window("living-view", "living", { x: 10, z: 0 }, { x: 10, z: 5 }),
                  window("kitchen-view", "kitchen", { x: 10, z: 5 }, { x: 10, z: 9 }),
                ],
              },
              {
                id: "upper",
                height: 2.8,
                rooms: {
                  landing: PLANS.hall,
                  bedroom: PLANS.front,
                  study: PLANS.back,
                },
                openings: [
                  {
                    id: "bedroom-door",
                    kind: "door",
                    door: { hinge: "right", hardware: "lever" },
                    between: { from: "landing", to: "bedroom" },
                    offset: 0,
                  },
                  {
                    id: "study-door",
                    kind: "door",
                    door: { hinge: "right", hardware: "lever" },
                    between: { from: "landing", to: "study" },
                    // The wall's +X points away from the filing cabinet.
                    offset: 1.3,
                    open: 90,
                  },
                  window("bedroom-view", "bedroom", { x: 10, z: 0 }, { x: 10, z: 5 }),
                  window("study-view", "study", { x: 10, z: 5 }, { x: 10, z: 9 }),
                ],
              },
            ],
            stairs: [
              {
                id: "main",
                from: { level: "ground", room: "hall" },
                to: { level: "upper", room: "landing" },
                run: { from: { x: 0.6, z: 1.5 }, to: { x: 0.6, z: 6.26 } },
                width: 1,
                steps: 17,
              },
            ],
          },
        ),
    },
    {
      id: "living",
      place: { on: ["house", "ground", "living"] },
      type: "place", location: { file: "src/executable/internal/environmentCaptureSubjects.ts", line: 293, column: 7 }, content: AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ file: "src/executable/internal/environmentCaptureSubjects.ts", line: 289, column: 130 },
          {
            coffeeHeight: 0.43,
            coffeeMass: 12,
            sofa: FURNITURE_INPUTS.seat.sofa,
            armchair: FURNITURE_INPUTS.seat.armchair,
            bookcaseMass: FURNITURE_INPUTS.storage.bookcase.mass,
            tableGap: 0.45,
            room: { type: "size", width: 5.85, depth: 4.85 },
          },
        ),
    },
    {
      id: "kitchen",
      place: { on: ["house", "ground", "kitchen"] },
      type: "place", location: { file: "src/executable/internal/environmentCaptureSubjects.ts", line: 303, column: 7 }, content: AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ file: "src/executable/internal/environmentCaptureSubjects.ts", line: 297, column: 130 },
          { counterLength: 1.8, counterMass: 65, counterHeight: 0.914, cooks: 1, room: { type: "size", width: 5.85, depth: 3.85 } },
        ),
    },
    {
      id: "bedroom",
      place: { on: ["house", "upper", "bedroom"] },
      type: "place", location: { file: "src/executable/internal/environmentCaptureSubjects.ts", line: 313, column: 7 }, content: AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ file: "src/executable/internal/environmentCaptureSubjects.ts", line: 305, column: 130 },
          {
            bed: "double",
            bedThickness: FURNITURE_INPUTS.bed.double.thickness,
            bedMass: FURNITURE_INPUTS.bed.double.mass,
            wardrobe: FURNITURE_INPUTS.storage.wardrobe,
            chest: FURNITURE_INPUTS.storage.chest,
            chestGap: 0.1,
            room: { type: "size", width: 5.85, depth: 4.85 },
          },
        ),
    },
    {
      id: "study",
      place: { on: ["house", "upper", "study"] },
      type: "place", location: { file: "src/executable/internal/environmentCaptureSubjects.ts", line: 323, column: 7 }, content: AutoMovieArchetypeEnvironmentFurnishing.officeKit({ file: "src/executable/internal/environmentCaptureSubjects.ts", line: 313, column: 130 },
          {
            deskLength: 1.4,
            deskMass: 28,
            chair: FURNITURE_INPUTS.seat.office,
            filing: FURNITURE_INPUTS.storage.filingCabinet,
            bookcaseMass: FURNITURE_INPUTS.storage.bookcase.mass,
            room: { type: "size", width: 5.85, depth: 3.85 },
            desks: 1,
            aisle: 0.915,
          },
        ),
    },
  ],
};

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
    type: "place", location: { file: "src/executable/internal/environmentCaptureSubjects.ts", line: 348, column: 5 }, content: AutoMovieArchetypeEnvironment.building({ file: "src/executable/internal/environmentCaptureSubjects.ts", line: 344, column: 128 },
        {
          type: "levels",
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
  type: "environment", location: { file: "src/executable/internal/environmentCaptureSubjects.ts", line: 381, column: 3 },
  id: "spans",
  seed: 5,
  entries: [
    gatehouse("bridge-from", 0, 2, 0, 1),
    gatehouse("bridge-to", 0, 2, 5, -1),
    {
      id: "bridge",
      type: "connect", location: { file: "src/executable/internal/environmentCaptureSubjects.ts", line: 389, column: 7 }, content: AutoMovieArchetypeEnvironment.passage({
        kind: "bridge",
        from: ["bridge-from", "room", "gate"],
        to: ["bridge-to", "room", "gate"],
        width: 1.5,
        color: "#aaa398",
        thickness: 0.18,
      }),
    },
    gatehouse("ramp-from", 5, 0, 0, 1),
    gatehouse("ramp-to", 5, 0.8, 8, -1),
    {
      id: "ramp",
      type: "connect", location: { file: "src/executable/internal/environmentCaptureSubjects.ts", line: 400, column: 7 }, content: AutoMovieArchetypeEnvironment.passage({
        kind: "ramp",
        from: ["ramp-from", "room", "gate"],
        to: ["ramp-to", "room", "gate"],
        width: 1.5,
        color: "#aaa398",
        thickness: 0.18,
      }),
    },
    gatehouse("stairs-from", 10, 0, 0, 1),
    gatehouse("stairs-to", 10, 2, 3.6, -1),
    {
      id: "stairs",
      type: "connect", location: { file: "src/executable/internal/environmentCaptureSubjects.ts", line: 411, column: 7 }, content: AutoMovieArchetypeEnvironment.passage({
        kind: "stairs",
        from: ["stairs-from", "room", "gate"],
        to: ["stairs-to", "room", "gate"],
        width: 1.5,
        color: "#aaa398",
        steps: 12,
      }),
    },
  ],
};
