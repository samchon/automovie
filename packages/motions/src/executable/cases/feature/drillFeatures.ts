import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanDrill } from "../../../templates/activity/exercise/AutoMovieMotionHumanDrill";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * The standing drills, on the working side the author names. A repeated drill
 * reaches its cues in turn and its working limb shows the row: the hips fall
 * and rise in a squat, the thigh comes level in a knee raise. A held stretch
 * or pose reaches `held1`, keeps it for the `hold` it is given, and returns to
 * standing; the side that does not work does not change its place.
 */
export function drillFeatures(
  stage: Partial<Record<AutoMovieMotionHumanDrill.Kind, Partial<Record<AutoMovieHumanSide,
    Omit<AutoMovieMotionHumanDrill.IDrill, "kind" | "side" | "count" | "hold"> & { hold?: number }
  >>>> = {},
): readonly IMotionFeatureCase[] {
  return SIDES.flatMap((side) =>
    KINDS.map(
      (kind): IMotionFeatureCase => ({
        name: `drill-${kind}-${side}`,
        location: { file: "packages/motions/src/executable/cases/feature/drillFeatures.ts", line: 25, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        get composition() {
          const exercise = stage[kind]?.[side];
          if (!exercise) throw new MissingMotionFeatureInput(`${side} ${kind} needs effort angles and phase times.`);
          const repeated = REPEATED.includes(kind);
          const hold = repeated ? exercise.hold : HOLD;
          if (hold === undefined) throw new MissingMotionFeatureInput(`${side} ${kind} needs effort hold seconds.`);
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "drill",
            location: { file: "packages/motions/src/executable/cases/feature/drillFeatures.ts", line: 35, column: 13 },
            ...AutoMovieMotionHumanDrill.drill({
              ...exercise, kind, side, hold, count: repeated ? 2 : 1,
            }),
          });
        },
        promises: [...cues(kind), ...observe(kind, side), END],
      }),
    ),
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
  const mine = (bone: "UpperLeg" | "LowerLeg" | "UpperArm") =>
    `${side}${bone}` as const;
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const angle = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
  switch (kind) {
    case "squat":
      return [
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: "bottom1",
          to: "top1",
          measure: "height",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
      ];
    case "kneeRaise":
      return [
        {
          type: "bend",
          bone: mine("UpperLeg"),
          axis: "flexion",
          during: { type: "at", instants: ["top1", "top2"] },
          // The thigh comes level, a right angle at the hip.
          minimum: 90 - angle,
        },
        bearing(other, ["top1", "top2"], true),
        bearing(side, ["top1", "top2"], false),
      ];
    case "quadStretch":
      return [
        {
          type: "bend",
          bone: mine("LowerLeg"),
          axis: "flexion",
          during: { type: "at", instants: ["held1"] },
          // The heel is drawn to the buttock.
          minimum: 135 - angle,
        },
        bearing(other, ["held1"], true),
        bearing(side, ["held1"], false),
      ];
    case "sideStretch":
      return [
        {
          type: "bend",
          bone: mine("UpperArm"),
          axis: "flexion",
          during: { type: "at", instants: ["held1"] },
          // The working arm is overhead.
          minimum: 170 - angle,
        },
      ];
    case "shoulderStretch":
      return [
        {
          type: "bend",
          bone: mine("UpperArm"),
          axis: "flexion",
          during: { type: "at", instants: ["held1"] },
          // The working arm is across the chest, level with the shoulder.
          minimum: 90 - angle,
          maximum: 90 + angle,
        },
      ];
    case "neckStretch":
      return [
        {
          type: "travel",
          point: { type: "joint", bone: "head" },
          from: { type: "film", bound: "start" },
          to: "held1",
          measure: "floor",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
      ];
    case "treePose":
      return [
        bearing(other, ["held1"], true),
        bearing(side, ["held1"], false),
        {
          type: "bend",
          bone: mine("LowerLeg"),
          axis: "flexion",
          during: { type: "at", instants: ["held1"] },
          // The sole is drawn up against the bearing thigh.
          minimum: 140 - angle,
        },
      ];
  }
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

/** Seconds each held row is asked to hold, shorter than any row's own. */
const HOLD: number = 2;
