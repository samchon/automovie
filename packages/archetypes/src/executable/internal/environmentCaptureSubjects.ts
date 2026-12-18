import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentItem,
  IAutoMovieEnvironmentRecipe,
  IAutoMovieModel,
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

function draw(recipe: IAutoMovieEnvironmentRecipe): IAutoMovieRenderDrawSubject {
  return {
    create: async (): Promise<IAutoMovieRenderDrawScene> => {
      const place: IAutoMovieEnvironment = requireArchetypeFixture(
        AutoMovieArchetypeEnvironment.create(recipe),
      );
      return build(place);
    },
  };
}

/** Draw every staged piece under one sun with shadows. */
function build({ stage, runtime }: IAutoMovieEnvironment): IAutoMovieRenderDrawScene {
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe8f0);
  const set: THREE.Group = new THREE.Group();
  set.name = "set";
  scene.add(set);
  const models: ReadonlyMap<string, IAutoMovieModel> = new Map(
    runtime.models.map((model) => [model.id, model]),
  );
  for (const { node, model, position, rotation } of stage.set) {
    const { object } = AutoMovieRenderSceneLayout.buildModel(models.get(model)!);
    object.name = node;
    object.position.set(position.x, position.y, position.z);
    if (rotation !== undefined)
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
    width: 1.4,
    height: 1.3,
    sill: 0.9,
  };
}

const HOUSE: IAutoMovieEnvironmentRecipe = {
  id: "site",
  seed: 5,
  items: {
    land: {
      at: { x: -5, y: 0, z: -5 },
      // The ground is open under the house, up to the outer faces of its walls.
      use: AutoMovieArchetypeEnvironment.terrain({
        size: { width: 20, depth: 20 },
        pads: {
          house: {
            outline: [
              { x: 4.925, z: 4.925 },
              { x: 15.075, z: 4.925 },
              { x: 15.075, z: 14.075 },
              { x: 4.925, z: 14.075 },
            ],
            height: 0,
            cut: true,
          },
        },
      }),
    },
    house: {
      use: AutoMovieArchetypeEnvironment.building({
        type: "levels",
        levels: [
          {
            id: "ground",
            rooms: { hall: PLANS.hall, living: PLANS.front, kitchen: PLANS.back },
            openings: [
              {
                id: "entrance",
                kind: "door",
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
                between: { from: "hall", to: "kitchen" },
                open: 90,
              },
              window("living-view", "living", { x: 10, z: 0 }, { x: 10, z: 5 }),
              window("kitchen-view", "kitchen", { x: 10, z: 5 }, { x: 10, z: 9 }),
            ],
          },
          {
            id: "upper",
            rooms: { landing: PLANS.hall, bedroom: PLANS.front, study: PLANS.back },
            openings: [
              { id: "bedroom-door", kind: "door", between: { from: "landing", to: "bedroom" } },
              {
                id: "study-door",
                kind: "door",
                between: { from: "landing", to: "study" },
                offset: -1.3,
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
      }),
    },
    living: {
      at: { anchor: "house/ground/living" },
      use: AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({
        room: { width: 5.85, depth: 4.85 },
      }),
    },
    kitchen: {
      at: { anchor: "house/ground/kitchen" },
      use: AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({
        room: { width: 5.85, depth: 3.85 },
      }),
    },
    bedroom: {
      at: { anchor: "house/upper/bedroom" },
      use: AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({
        room: { width: 5.85, depth: 4.85 },
      }),
    },
    study: {
      at: { anchor: "house/upper/study" },
      use: AutoMovieArchetypeEnvironmentFurnishing.officeKit({
        room: { width: 5.85, depth: 3.85 },
        desks: 1,
      }),
    },
  },
};

/**
 * A room of 3 by 3 m with its floor at `y`, whose opening `room/gate` lies at `z`
 * and faces the way that `side` states.
 */
function gatehouse(x: number, y: number, z: number, side: 1 | -1): IAutoMovieEnvironmentItem {
  return {
    at: { x, y, z },
    use: AutoMovieArchetypeEnvironment.building({
      type: "levels",
      levels: [
        {
          id: "room",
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
              width: 1.6,
              height: 2.2,
            },
          ],
        },
      ],
    }),
  };
}

const PASSAGES: IAutoMovieEnvironmentRecipe = {
  id: "spans",
  seed: 5,
  items: {
    "bridge-from": gatehouse(0, 2, 0, 1),
    "bridge-to": gatehouse(0, 2, 5, -1),
    bridge: {
      use: AutoMovieArchetypeEnvironment.passage({
        kind: "bridge",
        from: "bridge-from/room/gate",
        to: "bridge-to/room/gate",
        width: 1.5,
      }),
    },
    "ramp-from": gatehouse(5, 0, 0, 1),
    "ramp-to": gatehouse(5, 0.8, 8, -1),
    ramp: {
      use: AutoMovieArchetypeEnvironment.passage({
        kind: "ramp",
        from: "ramp-from/room/gate",
        to: "ramp-to/room/gate",
        width: 1.5,
      }),
    },
    "stairs-from": gatehouse(10, 0, 0, 1),
    "stairs-to": gatehouse(10, 2, 3.6, -1),
    stairs: {
      use: AutoMovieArchetypeEnvironment.passage({
        kind: "stairs",
        from: "stairs-from/room/gate",
        to: "stairs-to/room/gate",
        width: 1.5,
        steps: 12,
      }),
    },
  },
};
