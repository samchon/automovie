import { AutoMovieArchetypeBaseballBat, AutoMovieArchetypeGolfClub, AutoMovieArchetypeRacket } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPlay,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * The stances from which a ball is played: a batter's, a golfer's with two
 * waggles, a tennis player's ready position and the hop that widens it. Feet and tools are placed by the
 * performer's own shoulders, waist and forearm.
 */
export function sportStanceFeatures(): readonly IMotionFeatureCase[] {
  return [
    addressed("sport-baseball-battingStance", "baseball", {
      id: "bat",
      model: AutoMovieArchetypeBaseballBat.create({ location: here(), id: "bat", model: "s154", diameter: 0.064, handleDiameter: 0.025 }, 1),
      handle: "primaryGrip",
      support: "supportGrip",
    }, AutoMovieMotionHumanSport.baseball({
      kind: "battingStance", bat: "bat", hold: 0.7, ...LEAD,
      address: {
        ...stance(BAT_WIDTH),
        tool: {
          frame: before({ shoulderHeight: 0.9 }, { forearm: 0.9 }),
          // The barrel leans back over the right shoulder.
          pose: { position: { x: -0.1, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle(AHEAD)(20) },
          support: "supportGrip",
          freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
        },
      },
    }), BAT_WIDTH, [
      {
        // The barrel stands over the hands.
        type: "past", point: { type: "site", prop: "bat", site: "strike" }, of: { type: "site", prop: "bat", site: "primaryGrip" },
        along: UP, as: "share", minimum: Math.SQRT1_2, during: held("baseball"),
      },
    ]),
    golfAddress(),
    addressed("sport-racket-readyPosition", "racket", {
      id: "racket",
      model: AutoMovieArchetypeRacket.create({ location: here(), id: "racket", kind: "tennis", thickness: 0.024, handleLength: 0.185, neckRadius: 0.009, rimWidth: 0.011 }, 1),
      handle: "grip",
      support: "throat",
    }, AutoMovieMotionHumanSport.racket({
      kind: "readyPosition", implement: "racket", hold: 0.6, ...LEAD,
      address: {
        ...stance(READY_WIDTH),
        tool: {
          frame: before({ waistHeight: 0.9 }, { forearm: 1.1 }),
          pose: { position: { x: -0.14, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle(AHEAD)(-24) },
          support: "throat",
          freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
        },
      },
    }), READY_WIDTH, [
      {
        // The racket waits in front of the body, not beside it.
        type: "past", point: { type: "site", prop: "racket", site: "face" }, of: { type: "joint", bone: "chest" },
        along: AHEAD, minimum: 0, during: held("racket"),
      },
    ]),
    splitStep(),
  ];
}

/** A driver is set down behind the ball's place and waggled twice from a bent trunk. */
function golfAddress(): IMotionFeatureCase {
  const quarter = AutoMovieGeometryQuaternion.prepareAxisAngle(UP)(90);
  // The shaft leans back to the hands.
  const shaft = AutoMovieGeometryQuaternion.multiply(
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-22), quarter,
  );
  const ready: IMotionFeatureCase.IAt = { type: "at", instants: [at("racket", "ready")] };
  return addressed("sport-racket-golfAddress", "racket", {
    id: "club",
    model: AutoMovieArchetypeGolfClub.create({
      location: here(), id: "club", kind: "driver", headDensity: 2, shaftDiameter: 0.013, headHeight: 0.06,
      gripLength: 0.2667, gripDiameter: 0.024, mass: 0.29, headWidth: 0.11, headDepth: 0.1,
    }, 1),
    handle: "primaryGrip",
    support: "supportGrip",
  }, AutoMovieMotionHumanSport.racket({
    kind: "golfAddress", implement: "club", hold: 0.6, ...LEAD,
    address: {
      ...stance(GOLF_WIDTH),
      lean: 30,
      tool: {
        frame: before({}, { upperArm: 0.95, forearm: 0.95 }),
        pose: { position: { x: 0.08, y: 0.02, z: 0 }, rotation: shaft },
        support: "supportGrip",
        freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
        // The head goes back from the ball, away from where it will fly, and returns.
        waggle: { seconds: 0.25, pose: { position: { x: -0.17, y: 0.1, z: 0 }, rotation: shaft } },
      },
    },
  }), GOLF_WIDTH, [
    {
      // The trunk leans 25 to 45 degrees off the vertical.
      type: "past", point: { type: "joint", bone: "neck" }, of: { type: "joint", bone: "hips" }, along: AHEAD, as: "share",
      minimum: Math.sin((25 * Math.PI) / 180), maximum: Math.SQRT1_2, during: ready,
    },
    ...(["left", "right"] as const).map((side): IMotionFeaturePromise => ({
      // The hands hang under the shoulders.
      type: "past", point: { type: "joint", bone: `${side}Hand` }, of: { type: "joint", bone: `${side}UpperArm` },
      along: AHEAD, minimum: -0.1, maximum: 0.1, during: ready,
    })),
    {
      type: "swings", point: { type: "site", prop: "club", site: "head" }, along: { x: -1, y: 0, z: 0 }, count: 2, least: 0.1,
      during: { type: "between", from: at("racket", "ready"), to: at("racket", "back2") },
    },
  ]);
}

/** A stance taken in two steps, with both hands on the tool as long as it is held. */
function addressed(
  name: string,
  action: "baseball" | "racket",
  tool: { id: string; model: IAutoMovieModelDeclaration; handle: string; support: string },
  play: IAutoMovieMotionHumanPlay,
  width: number,
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    props: [{
      ...AutoMovieMotionHumanObject.prop({
        id: tool.id, location: here(), subject: tool.model,
        frame: { position: { x: -0.3, y: 0.8, z: 0.2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }),
      held: { subject: "a", side: "right", site: tool.handle },
    }],
    composition: AutoMovieMotionHumanChain.subject("a").play({ id: action, location: here(), ...play }),
    promises: [
      { type: "order", instants: ["stepStart", "plant", "ready", "relax"].map((event) => at(action, event)) },
      ...apart(width, held(action)),
      ...(["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise => ({
        type: "contact", part, with: tool.id, open: true, during: held(action),
      })),
      {
        // The supporting hand is on its own place, not merely on the tool.
        type: "meet", a: { type: "socket", socket: "gripLeft" }, b: { type: "site", prop: tool.id, site: tool.support },
        during: held(action),
      },
      {
        type: "travel", point: { type: "site", prop: tool.id, site: tool.handle }, from: at(action, "ready"), to: at(action, "relax"),
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      ...promises,
      { type: "end", base: "standing" },
    ],
  };
}

/** Both feet leave the floor together and come down together on a wider stance. */
function splitStep(): IMotionFeatureCase {
  const event = (name: string): IMotionFeatureCase.IEvent => at("racket", name);
  const middle: IMotionFeatureCase.IShare = { type: "share", from: event("takeoff"), to: event("landing"), share: 0.5 };
  return {
    name: "sport-racket-splitStep",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "racket", location: here(), ...AutoMovieMotionHumanSport.racket({
        kind: "splitStep", hand: "right", hold: 0.3,
        split: {
          feet: feet(SPLIT_WIDTH),
          dip: { seconds: 0.3, posture: GATHERED },
          takeoff: { seconds: 0.2, posture: UPRIGHT },
          flight: { seconds: 0.18, posture: UPRIGHT },
          absorb: { seconds: 0.2, posture: GATHERED },
          settle: { seconds: 0.3, posture: UPRIGHT },
        },
      }),
    }),
    promises: [
      { type: "order", instants: ["dip", "push", "takeoff", "landing", "absorb", "ready"].map(event) },
      { type: "height", bones: ["leftFoot", "rightFoot", "leftToes", "rightToes"], minimum: 0, during: { type: "at", instants: [middle] } },
      ...(["leftFoot", "rightFoot"] as const).map((part): IMotionFeaturePromise => ({
        type: "contact", part, open: true, during: { type: "at", instants: [event("absorb")] },
      })),
      ...apart(SPLIT_WIDTH, { type: "between", from: event("landing"), to: { type: "film", bound: "end" } }),
      {
        // The knees take up the landing.
        type: "travel", point: { type: "joint", bone: "hips" }, from: event("landing"), to: event("absorb"),
        measure: "height", maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      { type: "end", base: "standing" },
    ],
  };
}

/** The soles stand this many shoulder half-widths apart, as the action was told. */
function apart(width: number, during: IMotionFeatureCase.Span): readonly IMotionFeaturePromise[] {
  const slack = 0.05;
  return [{
    type: "apart", a: { type: "socket", socket: "soleLeft" }, b: { type: "socket", socket: "soleRight" }, on: "floor",
    per: { measures: ["shoulderHalfWidth"] }, minimum: width - slack, maximum: width + slack, during,
  }];
}

function held(action: "baseball" | "racket"): IMotionFeatureCase.IBetween {
  return { type: "between", from: at(action, "ready"), to: at(action, "relax") };
}

function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", action, event };
}

/** The left foot steps out first, and the right hand leads the tool. */
const LEAD = { first: "left", hand: "right", lift: 0.04 } as const;

/** The distances between the soles, in shoulder half-widths: choices of these cases. */
const BAT_WIDTH = 2.5;
const GOLF_WIDTH = 2.2;
const READY_WIDTH = 3;
const SPLIT_WIDTH = 3.5;

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

function stance(width: number): { feet: IAutoMovieMotionHumanBase.IFootTargets; step: readonly [number, number]; recovery: number } {
  return { feet: feet(width), step: [0.25, 0.45], recovery: 0.4 };
}

function feet(width: number): IAutoMovieMotionHumanBase.IFootTargets {
  const place = (side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: FLOOR, axes: "heading",
    x: { shares: { shoulderHalfWidth: (side === "left" ? 0.5 : -0.5) * width } },
  });
  return { left: place("left"), right: place("right") };
}

/** A frame ahead of the body at a height of its own. */
function before(
  height: NonNullable<IAutoMovieMotionFrameTargetProportional.ILength["shares"]>,
  ahead: NonNullable<IAutoMovieMotionFrameTargetProportional.ILength["shares"]>,
): IAutoMovieMotionFrameTarget {
  return { type: "proportional", of: FLOOR, axes: "heading", y: { shares: height }, z: { shares: ahead } };
}

/** The floor midway between the soles, turned as the performer stands. */
const FLOOR: IAutoMovieMotionFrameTarget = {
  type: "between", a: { type: "site", site: "soleLeft" }, b: { type: "site", site: "soleRight" }, axes: "root",
};

const UPRIGHT: IAutoMovieMotionHumanExerciseKey.IKey = { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} };

/** Bent hips and knees over flat feet. */
const GATHERED: IAutoMovieMotionHumanExerciseKey.IKey = {
  ...UPRIGHT,
  pitch: 16,
  joints: {
    leftUpperLeg: [46, 0, 0], rightUpperLeg: [46, 0, 0],
    leftLowerLeg: [65, 0, 0], rightLowerLeg: [65, 0, 0],
    leftFoot: [19, 0, 0], rightFoot: [19, 0, 0],
  },
};
