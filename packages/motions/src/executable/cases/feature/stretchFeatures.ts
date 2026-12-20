import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionHumanStretch } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanStretching } from "../../../templates/activity/exercise/AutoMovieMotionHumanStretching";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { need } from "./need";

type LateralKind = "neckSide" | "overheadSide";
type OtherKind = Exclude<IAutoMovieMotionHumanStretch.Kind, LateralKind>;

interface IStretchStage {
  neckSide?: Omit<AutoMovieMotionHumanStretching.ILateral, "kind" | "side" | "hold">;
  overheadSide?: Omit<AutoMovieMotionHumanStretching.IOverhead, "kind" | "side" | "hold">;
  other?: Partial<Record<OtherKind, IMotionFeatureCase["composition"]>>;
}

/**
 * A standing stretch reaches its depth, holds it, then lets go and stands, and
 * each pose shows what it is: the neck bends to its side, the crossing arm
 * goes across the chest, the overhead side bend lifts the hands, the calf and
 * the yoga poses step the stretched side's foot back and plant it, the
 * quadriceps stretch draws the heel to the hand on one foot, and the tree
 * stands on one foot.
 */
export function stretchFeatures(stage: IStretchStage = {}): readonly IMotionFeatureCase[] {
  return KINDS.map(
    (kind): IMotionFeatureCase => ({
      name: `stretch-${kind}`,
      location: { file: "packages/motions/src/executable/cases/feature/stretchFeatures.ts", line: 21, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        if (kind === "neckSide") {
          const spec = need(stage.neckSide, "stretch-neckSide needs authored share, enter and release timings.");
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "stretch",
            location: { file: "packages/motions/src/executable/cases/feature/stretchFeatures.ts", line: 25, column: 9 },
            ...AutoMovieMotionHumanStretching.stretch({ ...spec, kind: "neckSide", side: "right", hold: 3 }),
          });
        }
        if (kind === "overheadSide") {
          const spec = need(stage.overheadSide, "stretch-overheadSide needs authored share, arm angles, enter and release timings.");
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "stretch",
            location: { file: "packages/motions/src/executable/cases/feature/stretchFeatures.ts", line: 25, column: 9 },
            ...AutoMovieMotionHumanStretching.stretch({ ...spec, kind: "overheadSide", side: "right", hold: 3 }),
          });
        }
        return need(stage.other?.[kind], `stretch-${kind} needs an authored stretch composition.`);
      },
      promises: [
        { type: "order", instants: ["enter", "reachEnd", "release"] },
        { type: "last", from: "reachEnd", to: "release", minimum: 3 },
        ...observe(kind),
        { type: "end", base: "standing" },
      ],
    }),
  );
}

/** What the pose shows on the stretched right side. */
function observe(
  kind: IAutoMovieMotionHumanStretch.Kind,
): IMotionFeaturePromise[] {
  const angle: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
  const moved = (
    bone: "head" | "rightHand" | "leftHand" | "hips",
    measure: "floor" | "height",
  ): IMotionFeaturePromise => ({
    type: "travel",
    point: { type: "joint", bone },
    from: "enter",
    to: "reachEnd",
    measure,
    minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
  });
  switch (kind) {
    case "neckSide":
      return [moved("head", "floor")];
    case "crossBody":
      return [moved("rightHand", "floor")];
    case "overheadSide":
      return [moved("rightHand", "height"), moved("leftHand", "height")];
    case "calf":
      return [
        { type: "order", instants: ["enter", "lift", "landed", "reachEnd"] },
        { type: "order", instants: ["release", "gathered", "returned", "settled"] },
        ...feet(["leftFoot", "rightFoot"], true),
        moved("hips", "floor"),
      ];
    case "quadriceps":
      return [
        { type: "order", instants: ["enter", "lift", "reachEnd"] },
        {
          type: "bend",
          bone: "rightLowerLeg",
          axis: "flexion",
          during: { type: "at", instants: ["reachEnd"] },
          // The knee bends to at least 130 degrees, the heel to the hand.
          minimum: 130 - angle,
        },
        ...feet(["leftFoot"], true),
        ...feet(["rightFoot"], false),
      ];
    case "tree":
      return [
        { type: "order", instants: ["enter", "lift", "reachEnd"] },
        ...feet(["leftFoot"], true),
        ...feet(["rightFoot"], false),
      ];
    case "warriorOne":
    case "warriorTwo":
      return [
        { type: "order", instants: ["enter", "lift", "landed", "reachEnd"] },
        ...feet(["leftFoot", "rightFoot"], true),
        {
          type: "bend",
          bone: "rightUpperLeg",
          axis: "flexion",
          during: { type: "at", instants: ["reachEnd"] },
          // The front thigh sinks at most to level.
          maximum: 90 + angle,
        },
      ];
    case "triangle":
      return [
        { type: "order", instants: ["enter", "lift", "landed", "reachEnd"] },
        ...feet(["leftFoot", "rightFoot"], true),
        ...(["rightLowerLeg", "leftLowerLeg"] as const).map(
          (bone): IMotionFeaturePromise => ({
            type: "bend",
            bone,
            axis: "flexion",
            during: { type: "at", instants: ["reachEnd"] },
            // Both legs stay straight.
            maximum: angle,
          }),
        ),
      ];
  }
}

/** The feet bear on the floor at the held pose, or are off it. */
function feet(
  parts: readonly ("leftFoot" | "rightFoot")[],
  open: boolean,
): IMotionFeaturePromise[] {
  return parts.map(
    (part): IMotionFeaturePromise => ({
      type: "contact",
      part,
      kind: "plant",
      open,
      during: { type: "at", instants: ["reachEnd"] },
    }),
  );
}

/** The standing stretches. */
const KINDS = [
  "neckSide",
  "crossBody",
  "overheadSide",
  "calf",
  "quadriceps",
  "tree",
  "warriorOne",
  "warriorTwo",
  "triangle",
] as const satisfies readonly IAutoMovieMotionHumanStretch.Kind[];
