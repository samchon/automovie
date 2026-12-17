import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { BASKETBALL_SHOULDER_FRAME } from "../court-basketball/BASKETBALL_SHOULDER_FRAME";
import { COURT_CONTEST_CUTS } from "../court-basketball/COURT_CONTEST_CUTS";
import { actWithHand } from "../guard-pose/actWithHand";
import { performLayered } from "../layered-action/performLayered";
import { floorPoint } from "../locomotion/floorPoint";
import { SIDES } from "../reference-frames/SIDES";
import { armLengths } from "../throwing/releaseWrist";

/** The skills whose ball is implied, or thrown in from both hands. */
export type TeamSkill = "dribble" | "dig" | "set" | "ready" | "throwIn";

type Instant =
  | "start"
  | "preparation"
  | "ready"
  | "strokeStart"
  | "stroke"
  | "strokeEnd"
  | "relax"
  | "end";

/** Come to the ready position, play the ball and return over planted feet. */
export function playTeamSkill(
  context: IAutoMovieMotionHumanActionContext,
  kind: TeamSkill,
  p: IAutoMovieMotionHumanBallSport.IBase,
): ReturnType<typeof performLayered> {
  const standing: boolean = kind === "ready";
  return performLayered<Instant>(context, {
    family: "ballSport",
    decisive: "stroke",
    interrupts: COURT_CONTEST_CUTS,
    timing: {
      phases: [
        // Every time is provisional.
        {
          name: "preparation",
          length: kind === "throwIn" ? 0.7 : 0.5,
          event: false,
        },
        { name: "ready", length: 0, still: true },
        {
          name: "strokeStart",
          length:
            kind === "dribble"
              ? (p.count ?? 4) / BOUNCES
              : { dig: 0.25, set: 0.25, ready: 0, throwIn: 0.35 }[kind],
        },
        { name: "stroke", length: standing ? 0 : 0.2 },
        {
          name: "strokeEnd",
          // The ready stance is held as long as a racket's ready position.
          length: standing ? (p.hold ?? 0.6) : 0.2,
          still: true,
        },
        { name: "relax", length: 0.5 },
      ],
      ...(p.manner === undefined ? {} : { manner: p.manner }),
    },
    body: kind === "throwIn" ? sway() : [crouch(kind)],
    limbs: arms(kind, p),
    effects:
      kind === "throwIn" && p.prop !== undefined
        ? [
            AutoMovieMotionHumanCustody.prepareLaunch<Instant>({
              prop: p.prop,
              sides: SIDES,
              time: "stroke",
              aim:
                p.at === undefined
                  ? { type: "inherit" }
                  : p.flightDuration === undefined
                    ? {
                        type: "angle",
                        target: floorPoint(p.at),
                        elevation: RELEASE,
                        tolerance: 0,
                      }
                    : {
                        type: "target",
                        target: floorPoint(p.at),
                        duration: p.flightDuration,
                        tolerance: 0,
                      },
            }),
          ]
        : [],
  });
}

/** Dribble bounces per second (provisional). */
const BOUNCES: number = 2;

/** A throw-in's best release angle, degrees (Linthorne and Everett 2006). */
const RELEASE: number = 30;

/** A football's radius, metres (size 5, 68 to 70 cm around, the Laws of the Game). */
const FOOTBALL: number = 0.11;

/** Sink into the knees; the set rises out of them with the ball. */
function crouch(
  kind: Exclude<TeamSkill, "throwIn">,
): IAutoMovieMotionHumanOperand<Instant> {
  const [depth, pitch]: readonly [number, number] =
    kind === "dig" ? [0.08, 25] : kind === "set" ? [0.05, 5] : [0.05, 15];
  return AutoMovieMotionHumanTrunk.crouch({
    start: "start",
    end: kind === "set" ? "stroke" : "end",
    rise: { start: "start", end: "ready" },
    fall:
      kind === "set"
        ? { start: "strokeStart", end: "stroke" }
        : { start: "relax", end: "end" },
    depth: { shares: { stature: depth } },
    pitch,
  });
}

/** Arch back about the hips and flex through the throw (both provisional). */
function sway(): IAutoMovieMotionHumanOperand<Instant>[] {
  return [
    AutoMovieMotionHumanTrunk.lean<Instant>({
      start: "start",
      end: "stroke",
      rise: { start: "start", end: "ready" },
      fall: { start: "strokeStart", end: "stroke" },
      toward: { type: "heading", azimuth: 180 },
      angle: 10,
      share: "hips",
    }),
    AutoMovieMotionHumanTrunk.lean<Instant>({
      start: "strokeStart",
      end: "end",
      rise: { start: "strokeStart", end: "stroke" },
      fall: { start: "relax", end: "end" },
      toward: { type: "heading", azimuth: 0 },
      angle: 15,
      share: "hips",
    }),
  ];
}

/** Bring the hands to the skill's places. */
function arms(
  kind: TeamSkill,
  p: IAutoMovieMotionHumanBallSport.IBase,
): IAutoMovieMotionHumanOperand<Instant>[] {
  switch (kind) {
    case "dribble":
      return [
        actWithHand<Instant>(p.hand ?? { type: "dominant", limb: "hand" }, (side) => {
          const high: IAutoMovieMotionHumanEffectorGoal = dribbling(side, 0);
          return arm(side, "forward", [
            { type: "goal", goal: high, start: "ready", end: "strokeStart" },
            {
              type: "stroke",
              stroke: { type: "between", from: high, to: dribbling(side, 0.25) },
              count: p.count ?? 4,
              start: "strokeStart",
              end: "strokeEnd",
            },
            { type: "goal", goal: high, start: "strokeEnd", end: "relax" },
          ]);
        }),
      ];
    case "dig":
      return SIDES.map((side) =>
        arm(side, "forward", twoKeys(platform(side, 40), platform(side, 30))),
      );
    case "set":
      return SIDES.map((side) =>
        arm(
          side,
          "raised",
          twoKeys(
            setting(side, { shares: { stature: 1 } }),
            setting(side, {
              shares: { shoulderHeight: 1, upperArm: 0.92, forearm: 0.92 },
            }),
          ),
        ),
      );
    case "ready":
      return SIDES.map((side) =>
        arm(
          side,
          "forward",
          [
            {
              type: "goal",
              goal: palm(
                side,
                {
                  type: "proportional",
                  of: { type: "root" },
                  x: { shares: { shoulderHalfWidth: leftward(side) } },
                  y: { shares: { waistHeight: 1 } },
                  z: armLengths(0.8),
                },
                { x: -1, y: 0, z: 0 },
                { x: 0, y: 0, z: 1 },
              ),
              start: "ready",
              end: "relax",
            },
          ],
          "relaxed",
        ),
      );
    case "throwIn":
      return SIDES.map((side) => {
        const behind: IAutoMovieMotionFrameTargetProportional = {
          type: "proportional",
          of: { type: "link", link: "head" },
          axes: "heading",
          x:
            p.prop === undefined
              ? { metres: leftward(side) * FOOTBALL }
              : { radii: { [p.prop]: leftward(side) } },
          y: { shares: { headRadius: 1 } },
          // Drawn back behind the head's joint (provisional).
          z: armLengths(-0.15),
        };
        const inward: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
        const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
        return arm(
          side,
          "raised",
          twoKeys(
            palm(side, behind, inward, up),
            palm(side, alongRelease(side, behind), inward, up),
          ),
        );
      });
  }
}

/** Stretch to the ready place, the place at the stroke, and hold it to `relax`. */
function twoKeys(
  ready: IAutoMovieMotionHumanEffectorGoal,
  stroke: IAutoMovieMotionHumanEffectorGoal,
): IAutoMovieMotionHumanReach.IStage<Instant>[] {
  return [
    { type: "goal", goal: ready, start: "ready", end: "strokeStart" },
    { type: "goal", goal: stroke, start: "stroke", end: "relax" },
  ];
}

function arm(
  side: AutoMovieHumanSide,
  elbow: "forward" | "raised",
  stages: readonly IAutoMovieMotionHumanReach.IStage<Instant>[],
  shape: "flat" | "relaxed" = "flat",
): IAutoMovieMotionHumanOperand<Instant> {
  return AutoMovieMotionHumanReach.arm<Instant>({
    side,
    stages,
    elbow: { type: "preset", preset: elbow },
    shape,
    recourse: [],
    back: "end",
  });
}

/** The sign of a side along the performer's left. */
function leftward(side: AutoMovieHumanSide): 1 | -1 {
  return side === "left" ? 1 : -1;
}

/**
 * Hold a palm at a place, its normal and fingers given outward on its own side,
 * up and ahead.
 */
function palm(
  side: AutoMovieHumanSide,
  place: IAutoMovieMotionFrameTarget,
  normal: IAutoMovieVector3,
  fingers: IAutoMovieVector3,
): IAutoMovieMotionHumanEffectorGoal {
  const out: 1 | -1 = leftward(side);
  return {
    effector: { type: "hand", side, surface: "palm" },
    target: {
      type: "proportional",
      of: place,
      axes: "heading",
      facing: {
        y: { ...normal, x: out * normal.x },
        z: { ...fingers, x: out * fingers.x },
        exact: "y",
      },
    },
    align: "frame",
    track: "live",
  };
}

/** The palm over the ball beside the hip, pushed down by a share of the arm. */
function dribbling(
  side: AutoMovieHumanSide,
  pushed: number,
): IAutoMovieMotionHumanEffectorGoal {
  return palm(
    side,
    {
      type: "proportional",
      of: { type: "root" },
      x: { shares: { shoulderHalfWidth: 1.5 * leftward(side) } },
      y: { shares: { waistHeight: 1, upperArm: -pushed, forearm: -pushed } },
      z: armLengths(0.25),
    },
    { x: 0, y: -1, z: 0 },
    { x: 0, y: 0, z: 1 },
  );
}

/**
 * The palms together at the end of nearly straight arms that point degrees
 * below the horizontal (Volleyball Canada, Basic Passing; the angles are
 * provisional).
 */
function platform(
  side: AutoMovieHumanSide,
  below: number,
): IAutoMovieMotionHumanEffectorGoal {
  const along: IAutoMovieVector3 = {
    x: 0,
    y: -Math.sin((below * Math.PI) / 180),
    z: Math.cos((below * Math.PI) / 180),
  };
  return palm(
    side,
    {
      type: "proportional",
      of: BASKETBALL_SHOULDER_FRAME,
      y: armLengths(along.y),
      z: armLengths(along.z),
    },
    { x: -1, y: 0, z: 0 },
    along,
  );
}

/**
 * A setting hand at a height over the forehead.
 *
 * The palm faces up, ahead and in toward the ball, and the fingers point up,
 * back and out, so the thumbs point toward each other and back toward the eyes,
 * the window the overhead pass is coached to frame the ball in. Provisional: no
 * measured hand angles of a set were located.
 */
function setting(
  side: AutoMovieHumanSide,
  height: IAutoMovieMotionFrameTargetProportional.IDistance,
): IAutoMovieMotionHumanEffectorGoal {
  return palm(
    side,
    {
      type: "proportional",
      of: { type: "root" },
      x: { shares: { shoulderHalfWidth: 0.6 * leftward(side) } },
      y: height,
      z: armLengths(0.1),
    },
    { x: -0.3, y: 0.7, z: 0.648 },
    { x: 0.356, y: 0.712, z: -0.605 },
  );
}

/**
 * Where a hand has come over the head along the line of release, its arm
 * stretched to nine tenths (provisional).
 */
function alongRelease(
  side: AutoMovieHumanSide,
  behind: IAutoMovieMotionFrameTargetProportional,
): IAutoMovieMotionFrameTarget {
  const rise: number = (RELEASE * Math.PI) / 180;
  return {
    type: "extended",
    of: {
      ...behind,
      facing: {
        z: { x: 0, y: Math.sin(rise), z: Math.cos(rise) },
        y: { x: 0, y: Math.cos(rise), z: -Math.sin(rise) },
      },
    },
    limb: "arm",
    side,
    share: 0.9,
  };
}
