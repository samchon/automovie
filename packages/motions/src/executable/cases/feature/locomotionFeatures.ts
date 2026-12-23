import { AutoMovieArchetypeCrutch, AutoMovieArchetypeWalker } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance, AutoMovieGeometrySpace, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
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
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingOrder } from "./actingCase";
import { AHEAD as FORWARD, UP, goesTo, gripsOn, siteAt, still, workCase } from "./workCase";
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
    crutches("swingTo"),
    crutches("swingThrough"),
    crutches("fourPoint"),
    rollator(),
    rested(),
  ];
}

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/locomotionFeatures.ts", line: 1, column: 1,
};

/** Two rounds between forearm crutches, with the left leg spared. */
function crutches(mode: AutoMovieMotionHumanLocomotion.ICrutchWalk["mode"]): IMotionFeatureCase {
  const swings: boolean = mode !== "fourPoint";
  const step: number = { swingTo: 0.35, swingThrough: 0.75, fourPoint: 0.3 }[mode];
  const crutch = (side: AutoMovieHumanSide) => socialActCase.fixture(`${side}Crutch`, AutoMovieArchetypeCrutch.create({
    location: LOCATION, id: `${side}Crutch`, height: 0.8, shaft: 0.011, baseRadius: 0.023, baseHeight: 0.037, cuffSection: 0.007, topSetback: 0.06,
  }, 1), socialActCase.at(side === "left" ? 0.28 : -0.28, 0, 0.12));
  return workCase({
    name: `locomotion-crutches-${mode}`, props: [crutch("left"), crutch("right")],
    play: AutoMovieMotionHumanLocomotion.crutchAndWalkerNuances({
      mode, props: ["leftCrutch", "rightCrutch"], injuredLeg: "left", stations: [step, 2 * step].map((z) => socialActCase.world(0, 0, z)),
      seconds: { reach: 0.7, tip: 0.5, foot: 0.6, shift: 0.25, settle: 0.5 },
    }),
    promises: [
      ...(swings ? [
        actingOrder("held", "tipsUp1", "tipsDown1", "footUp1", "footPass1", "footDown1", "tipsUp2", "tipsDown2", "footUp2", "footDown2"),
        still("leftCrutch", "tip", "tipsDown1", "tipsUp2"), still("rightCrutch", "tip", "tipsDown1", "tipsUp2"),
        {
          type: "past" as const, point: { type: "socket" as const, socket: "soleLeft" as const }, of: { type: "world" as const, point: HERE }, along: UP,
          during: actingAt("footPass1", "footPass2"), minimum: 0.04,
        },
      ] : [
        actingOrder("held", "rightTipDown1", "leftFootDown1", "leftTipDown1", "rightFootDown1", "rightTipDown2", "leftFootDown2", "leftTipDown2", "rightFootDown2"),
        still("rightCrutch", "tip", "rightTipDown1", "rightTipUp2"),
      ]),
      gripsOn("left", "leftCrutch", "grip", "held", "end"), gripsOn("right", "rightCrutch", "grip", "held", "end"),
      { type: "end", base: "standing" },
    ],
  });
}

const ROLLATOR = () => socialActCase.fixture("rollator", AutoMovieArchetypeWalker.create({
  location: LOCATION, id: "rollator", variant: "rollator", ...AutoMovieArchetypeWalker.ROLLATOR_REFERENCE,
}, 1), socialActCase.at(0, 0, 0.5));

const ROLLED = AutoMovieMotionHumanLocomotion.crutchAndWalkerNuances({
  mode: "wheeledRollator", props: ["rollator"], route: { target: world({ x: 0, y: 0, z: 2 }), arrivalFacing: "path", pace: AutoMovieMotionHumanPace.SLOW },
  seconds: { reach: 0.8, brake: 0.5, settle: 0.4 },
});

/** Two metres behind a rollator, which rolls all the way and stops under its brakes. */
function rollator(): IMotionFeatureCase {
  return workCase({
    name: "locomotion-rollator", props: [ROLLATOR()], play: ROLLED,
    promises: [
      actingOrder("roll", "brake", "stop"),
      gripsOn("left", "rollator", "leftGrip", "roll", "stop"), gripsOn("right", "rollator", "rightGrip", "roll", "stop"),
      goesTo("rollator", "tip", "roll", "stop", FORWARD, 1.9),
      // The point between its wheels neither rises nor sinks.
      {
        type: "past", point: siteAt("rollator", "tip"), of: { type: "world", point: HERE }, along: UP,
        during: actingDuring("start", "end"), minimum: -Tolerance.FILM_SITE, maximum: Tolerance.FILM_SITE,
      },
      still("rollator", "tip", "stop", "end"),
      { type: "end", base: "standing" },
    ],
  });
}

/** The walker turns round before the rollator and sits down on it. */
function rested(): IMotionFeatureCase {
  return workCase({
    name: "locomotion-rollator-seat", props: [ROLLATOR()],
    before: [ROLLED, AutoMovieMotionHumanLocomotion.turnInPlace({ facing: { type: "yaw", yaw: 180 }, seconds: 3 })],
    play: AutoMovieMotionHumanEveryday.sit({ descent: 0.8, forward: 0.3, settle: 0.4, hold: 0.3, seat: { carrier: "rollator", point: "seat" } }),
    promises: [
      { type: "contact", part: "seat", with: "rollator", open: true, during: actingAt("end") },
      still("rollator", "tip", "start", "end"),
      { type: "end", base: "seated" },
    ],
  });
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
