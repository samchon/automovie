import { AutoMovieArchetypeCrutch, AutoMovieArchetypeWalker } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance, AutoMovieGeometrySpace, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type {
  AutoMovieHumanSide,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanWalkableFloor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanPace } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanPace";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanLocomotion } from "../../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { actPromises as See } from "../internal/actPromises";
import { gaitPromises } from "../internal/gaitPromises";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingOrder } from "./actingCase";
import { AHEAD as FORWARD, UP, goesTo, gripsOn, region, siteAt, still, workCase, X } from "./workCase";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Starts, stops, turns and changes of direction on a level floor: each action
 * leaves the body standing where it was sent, the way it was told to go and to face.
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
    // A foot is always on the floor in a walk, and never between two landings of a run.
    stands(
      "travel-walk",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "travel",
        location: here(),
        ...AutoMovieMotionHumanLocomotion.travel({ mode: "walk", path: [AHEAD], wait: 0.5, seconds: 6, hold: 0.7 }),
      }),
      AHEAD,
      ["move", "arrive"],
      [
        gaitPromises.keepsFloor(),
        // It stands before it leaves and after it arrives.
        { type: "last", from: { type: "film", bound: "start" }, to: "move", minimum: 0.5 - Tolerance.FILM_REFINEMENT, maximum: 0.5 + Tolerance.FILM_REFINEMENT },
        { type: "last", from: "arrive", to: { type: "film", bound: "end" }, minimum: 0.7 - Tolerance.FILM_REFINEMENT },
        { type: "travel", point: { type: "joint", bone: "hips" }, measure: "floor", from: { type: "film", bound: "start" }, to: "move", maximum: 0.05 },
        faces({ x: 0, y: 0, z: 1 }, ["move", "arrive"]),
      ],
    ),
    stands(
      "travel-run",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "travel",
        location: here(),
        ...AutoMovieMotionHumanLocomotion.travel({ mode: "run", path: [FAR], seconds: 5 }),
      }),
      FAR,
      ["move", "arrive"],
      [gaitPromises.leavesFloor(), gaitPromises.outruns({ along: FORWARD }, gaitPromises.SPEED.fast, 0.5)],
    ),
    stands(
      "travel-backpedal",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "travel",
        location: here(),
        ...AutoMovieMotionHumanLocomotion.travel({ mode: "backpedal", path: [BEHIND], seconds: 6 }),
      }),
      BEHIND,
      ["move", "arrive"],
      // It goes back and looks ahead all the while.
      [gaitPromises.keepsFloor(), faces({ x: 0, y: 0, z: 1 }, [0.2, 0.4, "arrive"])],
    ),
    stands(
      "travel-facing",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "travel",
        location: here(),
        ...AutoMovieMotionHumanLocomotion.travel({ mode: "walk", path: [AHEAD], facing: { type: "yaw", yaw: 90 }, seconds: 7 }),
      }),
      AHEAD,
      ["move", "arrive"],
      // It goes sideways, to its own right.
      [gaitPromises.keepsFloor(), faces(X, [0.4, 0.5, "arrive"])],
    ),
    stands(
      "navigate",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "navigate",
        location: here(),
        ...AutoMovieMotionHumanLocomotion.navigate({ floor: floor(), to: ACROSS, seconds: 8 }),
      }),
      ACROSS,
      ["move", "arrive"],
      // The hips and both soles stay off the solid on the straight line.
      [{ type: "joint", bone: "hips" } as const, region("soleLeft"), region("soleRight")].flatMap((point) =>
        gaitPromises.goesRound(point, SOLID.middle, SOLID.half, 0.2, {
          type: "between", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" },
        })),
    ),
    stands(
      "turn-in-place",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "turnInPlace",
        location: here(),
        ...AutoMovieMotionHumanLocomotion.turnInPlace({ facing: { type: "yaw", yaw: 90 }, seconds: 4 }),
      }),
      HERE,
      ["move", "arrive"],
      [faces(X, ["arrive"]), gaitPromises.keepsFloor({ at: (event) => event === "footfall2" ? "move" : "arrive" })],
    ),
    // Toward a place on the right and behind.
    stands(
      "turn-in-place-to-point",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "turnInPlace",
        location: here(),
        ...AutoMovieMotionHumanLocomotion.turnInPlace({ facing: world({ x: -3, y: 0, z: -4 }), seconds: 4 }),
      }),
      HERE,
      ["move", "arrive"],
      [faces({ x: -0.6, y: 0, z: -0.8 }, ["arrive"])],
    ),
    {
      name: "locomotion-side-shuffle",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "sideShuffle",
        location: here(),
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
        location: here(),
        ...AutoMovieMotionHumanLocomotion.crouchWalk({
          target: world(AHEAD),
          pace: AutoMovieMotionHumanPace.SLOW,
          pelvis: -LOWERED,
          seconds: 6,
        }),
      }),
      AHEAD,
      ["move", "arrive"],
      // The pelvis goes along at one height, lower by the stated share of the legs.
      [0.3, 0.4, 0.5].map((share) => ({
        type: "travel", point: { type: "joint", bone: "hips" }, measure: "height", per: { measures: ["hipHeight"] },
        from: { type: "film", bound: "start" }, to: { type: "share", from: "move", to: "arrive", share },
        minimum: -LOWERED - 0.01, maximum: -LOWERED + 0.01,
      })),
    ),
    {
      ...stands(
        "route-with-stop",
        AutoMovieMotionHumanChain.subject("a").play({
          id: "routeWithStop",
          location: here(),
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
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        if (!cane) throw new MissingMotionFeatureInput("Missing cane model and station timing.");
        return [AutoMovieMotionHumanObject.prop({
          id: "cane",
          location: here(),
          subject: cane.model,
          frame: { position: CANE, rotation: AutoMovieGeometryQuaternion.identity() },
        })];
      },
      get composition() {
        if (!cane) throw new MissingMotionFeatureInput("Missing cane clearance, reach, plant and toe-off times.");
        const { clearance, footLift, reach, plantAt, stepAt, trailAt } = cane;
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "aidWalk",
          location: here(),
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
          type: "meet", a: { type: "socket", socket: "gripRight" }, b: { type: "site", prop: "cane", site: "grip" },
          during: { type: "between", from: "aidReady", to: { type: "film", bound: "end" } },
        },
        // The body and the tip of the cane go on by five stations, and the tip stays where it is planted.
        {
          type: "travel", point: { type: "joint", bone: "hips" }, along: { x: 0, y: 0, z: 1 },
          from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" }, minimum: 5 * AIDED_STEP - 0.05, maximum: 5 * AIDED_STEP + 0.05,
        },
        ...[1, 2, 3, 4, 5].map((n): IMotionFeaturePromise => ({
          type: "meet", a: { type: "site", prop: "cane", site: "tip" },
          b: { type: "world", point: { ...CANE, z: CANE.z + n * AIDED_STEP } }, during: { type: "at", instants: [`aidPlant${n}`] },
        })),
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

const LOCATION = here();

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
        // The spared foot never comes down.
        {
          type: "past" as const, point: { type: "socket" as const, socket: "soleLeft" as const }, of: { type: "world" as const, point: HERE }, along: UP,
          during: actingDuring("tipsDown1", "end"), minimum: 0.04,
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

/** An action that ends with the hips over `at`, its events in the given order, and what else is seen of it. */
function stands(
  label: string,
  chain: AutoMovieMotionHumanChainCore,
  at: IAutoMovieVector3,
  events: readonly [string, string],
  seen: readonly IMotionFeaturePromise[] = [],
  decisive: string = "arrive",
): IMotionFeatureCase {
  return {
    name: `locomotion-${label}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: chain,
    promises: [
      { type: "order", instants: events },
      meetsAt(at, decisive),
      ...seen,
      { type: "end", base: "standing" },
    ],
  };
}

/**
 * The left shoulder joint lies from the right one as in a body that faces this way of the
 * floor, within the swing of the shoulders in a walk, at events and at shares from `move`
 * to `arrive`.
 */
function faces(way: IAutoMovieVector3, at: readonly (string | number)[]): IMotionFeaturePromise {
  return {
    type: "past", point: See.joint("a", "leftUpperArm"), of: See.joint("a", "rightUpperArm"),
    along: { x: way.z, y: 0, z: -way.x }, as: "share", minimum: Math.cos(15 * Math.PI / 180),
    during: {
      type: "at",
      instants: at.map((row) => typeof row === "string" ? row : { type: "share", from: "move", to: "arrive", share: row }),
    },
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
    obstacles: [{
      footprint: corners(
        [SOLID.middle.x - SOLID.half.x, SOLID.middle.x + SOLID.half.x], [SOLID.middle.z - SOLID.half.z, SOLID.middle.z + SOLID.half.z],
      ),
      top: 1,
    }],
  };
}

/** The solid on the straight line of `navigate`, and half its sides, metres. */
const SOLID = { middle: { x: 0, z: 2 }, half: { x: 0.5, z: 0.5 } } as const;

/** How far the crouched walk lowers the pelvis, hip heights. */
const LOWERED: number = 0.15;

/** The floor points the actions go to, in world metres. */
const HERE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const FAR: IAutoMovieVector3 = { x: 0, y: 0, z: 8 };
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
