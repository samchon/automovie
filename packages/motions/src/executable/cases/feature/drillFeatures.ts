import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanDrill } from "../../../templates/activity/exercise/AutoMovieMotionHumanDrill";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * The standing drills, on the working side the author names, with no angles from the case.
 * A repeated drill reaches its cues in turn and its working limb shows the row: the hips
 * fall and rise in a squat, the thigh comes level in a knee raise. A held stretch or pose
 * reaches `held1`, keeps it for the `hold` it is given, and returns to standing.
 */
export function drillFeatures(): readonly IMotionFeatureCase[] {
  return SIDES.flatMap((side) =>
    KINDS.map((kind): IMotionFeatureCase => {
      const repeated = REPEATED.includes(kind);
      return {
        name: `drill-${kind}-${side}`,
        location: here(),
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "drill",
          location: here(),
          ...AutoMovieMotionHumanDrill.drill({
            kind, side, enter: 0.4, reach: 1, hold: repeated ? 0.3 : HOLD, return: 1, release: 0.4,
            count: repeated ? 2 : 1,
          }),
        }),
        promises: [...cues(kind), ...observe(kind, side), END],
      };
    }),
  );
}

/** The cues a row reaches, in order. */
function cues(kind: AutoMovieMotionHumanDrill.Kind): IMotionFeaturePromise[] {
  if (kind === "squat")
    return [
      {
        type: "order",
        instants: ["lower1", "bottom1", "rise1", "top1", "lower2", "bottom2"],
      },
    ];
  if (kind === "kneeRaise")
    return [
      {
        type: "order",
        instants: ["raise1", "top1", "lower1", "stood1", "raise2", "top2"],
      },
    ];
  return [
    { type: "order", instants: ["held1", "release"] },
    { type: "last", from: "held1", to: "release", minimum: HOLD },
  ];
}

/** What the working limb shows at the pose, on the working side. */
function observe(
  kind: AutoMovieMotionHumanDrill.Kind,
  side: AutoMovieHumanSide,
): IMotionFeaturePromise[] {
  const mine = (bone: "LowerLeg" | "LowerArm") =>
    `${side}${bone}` as const;
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const angle = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
  const held: IMotionFeatureCase.Span = { type: "between", from: "held1", to: "withdraw1" };
  /** Metres to the performer's own working side. */
  const outward: IAutoMovieVector3 = { x: side === "left" ? 1 : -1, y: 0, z: 0 };
  switch (kind) {
    case "squat":
      return [
        { type: "travel", point: HIPS, from: "bottom1", to: "top1", measure: "height", minimum: 0.25 },
        { type: "travel", point: HIPS, from: "top1", to: "bottom2", measure: "height", maximum: -0.25 },
        level("left", ["bottom1", "bottom2"]), level("right", ["bottom1", "bottom2"]),
        bearing("left", ["bottom1", "top1"], true), bearing("right", ["bottom1", "top1"], true),
      ];
    case "kneeRaise":
      return [
        level(side, ["top1", "top2"]),
        { type: "bend", bone: mine("LowerLeg"), axis: "flexion", during: { type: "at", instants: ["top1"] }, minimum: 90 - angle },
        bearing(other, ["top1", "top2"], true),
        bearing(side, ["top1", "top2"], false),
        bearing(side, ["stood1"], true),
      ];
    case "quadStretch":
      return [
        // The hand of the same side holds the foot at the buttock, under a thigh that stays down.
        { type: "apart", a: at(sided("heel", side)), b: at("seat"), during: held, maximum: 0.25 },
        { type: "apart", a: at(sided("palm", side)), b: at(sided("footTop", side)), during: held, maximum: 0.06 },
        { type: "past", point: at(sided("hip", side)), of: at(sided("knee", side)), along: UP, during: held, minimum: 0.25 },
        bearing(other, ["held1", "withdraw1"], true),
        bearing(side, ["held1", "withdraw1"], false),
      ];
    case "sideStretch":
      return [
        { type: "past", point: at(sided("palm", side)), of: at("crown"), along: UP, during: held, minimum: 0 },
        // The head and the raised hand go over to the other side of the feet.
        { type: "travel", point: { type: "joint", bone: "head" }, from: START, to: "held1", along: outward, maximum: -0.1 },
        { type: "past", point: at("crown"), of: at(sided("palm", side)), along: outward, during: held, minimum: 0 },
        bearing("left", ["held1"], true), bearing("right", ["held1"], true),
      ];
    case "shoulderStretch":
      return [
        // The straight arm lies across the chest with the other palm on its elbow.
        { type: "past", point: at("sternum"), of: at(sided("palm", side)), along: outward, during: held, minimum: 0.1 },
        { type: "bend", bone: mine("LowerArm"), axis: "flexion", during: held, maximum: 5 + angle },
        { type: "meet", a: at(sided("palm", other)), b: at(sided("elbow", side)), during: held },
      ];
    case "neckStretch":
      return [
        { type: "travel", point: at("crown"), from: START, to: "held1", along: outward, minimum: 0.05 },
        { type: "travel", point: at(sided("shoulder", side)), from: START, to: "held1", maximum: 0.02 },
      ];
    case "treePose":
      return [
        bearing(other, ["held1", "withdraw1"], true),
        bearing(side, ["held1", "withdraw1"], false),
        { type: "meet", a: at(sided("sole", side)), b: at(sided("thighInner", other)), during: held },
        // The knee opens to its own side and both hands stand over the head.
        { type: "past", point: at(sided("knee", side)), of: at(sided("hip", side)), along: outward, during: held, minimum: 0.05 },
        { type: "past", point: at("palmLeft"), of: at("crown"), along: UP, during: held, minimum: 0.1 },
        { type: "past", point: at("palmRight"), of: at("crown"), along: UP, during: held, minimum: 0.1 },
      ];
  }
}

/** The thigh lies level: its knee is no more than a hand's breadth above or below the hip. */
function level(side: AutoMovieHumanSide, instants: readonly string[]): IMotionFeaturePromise {
  return {
    type: "past", point: { type: "joint", bone: `${side}LowerLeg` }, of: { type: "joint", bone: `${side}UpperLeg` },
    along: UP, during: { type: "at", instants }, minimum: -0.1, maximum: 0.1,
  };
}

function at(region: AutoMovieHumanoidRegion): IMotionFeaturePoint {
  return { type: "region", region };
}

/** A foot bears at the instants, or does not. */
function bearing(
  side: AutoMovieHumanSide,
  instants: string[],
  open: boolean,
): IMotionFeaturePromise {
  return {
    type: "contact",
    part: side === "left" ? "leftFoot" : "rightFoot",
    kind: "plant",
    open,
    during: { type: "at", instants },
  };
}

const HIPS: IMotionFeaturePoint = { type: "joint", bone: "hips" };
const START: IMotionFeatureCase.Instant = { type: "film", bound: "start" };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const END: IMotionFeaturePromise = { type: "end", base: "standing" };

const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];

const KINDS: readonly AutoMovieMotionHumanDrill.Kind[] = [
  "squat",
  "kneeRaise",
  "quadStretch",
  "sideStretch",
  "shoulderStretch",
  "neckStretch",
  "treePose",
];

/** The rows that repeat instead of holding. */
const REPEATED: readonly AutoMovieMotionHumanDrill.Kind[] = [
  "squat",
  "kneeRaise",
];

/** Seconds each held row is asked to hold, long enough to be seen. */
const HOLD: number = 2;
