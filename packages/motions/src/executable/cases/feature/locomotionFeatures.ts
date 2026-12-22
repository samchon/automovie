import { AutoMovieGeometryFilmToleranceOperations as Tolerance, AutoMovieGeometrySpace, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type {
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanWalkableFloor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanPace } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanPace";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanLocomotion } from "../../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Starts, stops, turns and changes of direction on a level floor: each action
 * leaves the body standing where it was sent, and each one's own events come in
 * the order its law states.
 */
export function locomotionFeatures(cane?: {
  model: IAutoMovieModelDeclaration;
  clearance: number;
  footLift?: number;
  reach: number;
  plantAt: number;
  stepAt: number;
  trailAt: number;
}): readonly IMotionFeatureCase[] {
  return [
    ...(["walk", "run"] as const).map(
      (mode): IMotionFeatureCase =>
        stands(
          `travel-${mode}`,
          AutoMovieMotionHumanChain.subject("a").play({
            id: "travel",
            location: { file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 37, column: 13 },
            ...AutoMovieMotionHumanLocomotion.travel({ mode, path: [AHEAD], seconds: 6 }),
          }),
          AHEAD,
          ["move", "arrive"],
        ),
    ),
    stands(
      "travel-backpedal",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "travel",
        location: { file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 48, column: 9 },
        ...AutoMovieMotionHumanLocomotion.travel({ mode: "backpedal", path: [BEHIND], seconds: 6 }),
      }),
      BEHIND,
      ["move", "arrive"],
    ),
    stands(
      "navigate",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "navigate",
        location: { file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 58, column: 9 },
        ...AutoMovieMotionHumanLocomotion.navigate({ floor: floor(), to: ACROSS, seconds: 8 }),
      }),
      ACROSS,
      ["move", "arrive"],
    ),
    stands(
      "turn-in-place",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "turnInPlace",
        location: { file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 68, column: 9 },
        ...AutoMovieMotionHumanLocomotion.turnInPlace({ facing: { type: "yaw", yaw: 90 }, seconds: 4 }),
      }),
      HERE,
      ["move", "arrive"],
    ),
    {
      name: "locomotion-side-shuffle",
      location: { file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 76, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "sideShuffle",
        location: { file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 78, column: 9 },
        ...AutoMovieMotionHumanLocomotion.sideShuffle({ travel: SIDE, leadSeconds: 0.5, followSeconds: 0.5 }),
      }),
      promises: [
        { type: "order", instants: ["follow", "step1"] },
        { type: "meet", a: { type: "root" }, b: { type: "world", point: SIDE },
          during: { type: "at", instants: ["step1"] }, on: "floor" },
        // The calibrated hips can stand off the rig origin at entry.
        { type: "travel", point: { type: "joint", bone: "hips" }, measure: "floor",
          from: { type: "film", bound: "start" }, to: "step1",
          minimum: SIDE.x - Tolerance.FILM_SITE, maximum: SIDE.x + Tolerance.FILM_SITE },
        { type: "end", base: "standing" },
      ],
    },
    stands(
      "crouch-walk",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "crouchWalk",
        location: { file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 89, column: 9 },
        ...AutoMovieMotionHumanLocomotion.crouchWalk({
          target: world(AHEAD),
          pace: AutoMovieMotionHumanPace.SLOW,
          pelvis: -0.15,
          seconds: 6,
        }),
      }),
      AHEAD,
      ["move", "arrive"],
    ),
    {
      ...stands(
        "route-with-stop",
        AutoMovieMotionHumanChain.subject("a").play({
          id: "routeWithStop",
          location: { file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 104, column: 11 },
          ...AutoMovieMotionHumanLocomotion.routeWithStop({
            target: world(AHEAD),
            stop: world(HALFWAY),
            firstSeconds: 4,
            secondSeconds: 4,
          }),
        }),
        AHEAD,
        ["resume", "arrive"],
      ),
      promises: [
        { type: "order", instants: ["resume", "arrive"] },
        {
          type: "meet",
          a: { type: "root" },
          b: { type: "world", point: HALFWAY },
          during: { type: "at", instants: ["resume"] },
          on: "floor",
        },
        meetsAt(AHEAD, "arrive"),
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "locomotion-aid-walk",
      location: { file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 130, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        if (!cane) throw new MissingMotionFeatureInput("Missing cane model and station timing.");
        return [AutoMovieMotionHumanObject.prop({
          id: "cane",
          location: { file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 136, column: 11 },
          subject: cane.model,
          frame: { position: CANE, rotation: AutoMovieGeometryQuaternion.identity() },
        })];
      },
      get composition() {
        if (!cane) throw new MissingMotionFeatureInput("Missing cane clearance, reach, plant and toe-off times.");
        const { clearance, footLift, reach, plantAt, stepAt, trailAt } = cane;
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "aidWalk",
          location: { file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 146, column: 11 },
          ...AutoMovieMotionHumanLocomotion.aidWalk({
            kind: "cane", hand: "right", clearance, reach,
            ...(footLift === undefined ? {} : { footLift }),
            prop: "cane",
            stations: [
              { plantAt, stepAt, trailAt, x: 0, z: AIDED_STEP, duration: 4 },
              ...[2, 3, 4, 5].map((step) => ({ plantAt, stepAt, trailAt, x: 0, z: step * AIDED_STEP, duration: 4 })),
            ],
          }),
        });
      },
      promises: [
        { type: "order", instants: ["aidReady", "aidPlant1"] },
        {
          type: "meet",
          a: { type: "socket", socket: "gripRight" },
          b: { type: "site", prop: "cane", site: "grip" },
          during: { type: "at", instants: ["aidReady"] },
        },
        { type: "end", base: "standing" },
      ],
    },
  ];
}

/** An action that ends with the hips over `at`, its events in the given order. */
function stands(
  label: string,
  chain: AutoMovieMotionHumanChainCore,
  at: IAutoMovieVector3,
  events: readonly [string, string],
  decisive: string = "arrive",
): IMotionFeatureCase {
  return {
    name: `locomotion-${label}`,
    location: { file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 178, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: chain,
    promises: [
      { type: "order", instants: events },
      meetsAt(at, decisive),
      { type: "end", base: "standing" },
    ],
  };
}

/** The root stands over a world point, on the floor, at an event. */
function meetsAt(point: IAutoMovieVector3, event: string): IMotionFeaturePromise {
  return {
    type: "meet",
    a: { type: "root" },
    b: { type: "world", point },
    during: { type: "at", instants: [event] },
    on: "floor",
  };
}

/** A floor point as a frame target. */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

/** A floor 4 m by 6 m with a solid across the straight line to `ACROSS`. */
function floor(): IAutoMovieMotionHumanWalkableFloor {
  const corners = (
    x: readonly [number, number],
    z: readonly [number, number],
  ): IAutoMovieVector3[] => [
    { x: x[0], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[1] },
    { x: x[0], y: 0, z: z[1] },
  ];
  return {
    area: {
      outer: AutoMovieGeometrySpace.footprintRing(corners([-2, 2], [-1, 5])),
      holes: [],
    },
    obstacles: [{ footprint: corners([-0.5, 0.5], [1.5, 2.5]), top: 1 }],
  };
}

/** The floor points the actions go to, in world metres. */
const HERE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const HALFWAY: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };
const BEHIND: IAutoMovieVector3 = { x: 0, y: 0, z: -2 };
const ACROSS: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const SIDE: IAutoMovieVector3 = { x: 0.6, y: 0, z: 0 };

/**
 * Metres one cane station advances: the aid and both feet cover it once, so it
 * is a step and not the length of the walk.
 */
const AIDED_STEP: number = 0.3;

/** The cane stands on its tip within the right hand's reach. */
const CANE: IAutoMovieVector3 = { x: -0.25, y: 0, z: 0.2 };
