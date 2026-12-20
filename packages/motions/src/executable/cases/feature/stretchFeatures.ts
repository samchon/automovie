import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionHumanBase, IAutoMovieMotionHumanStretch } from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanStretching } from "../../../templates/activity/exercise/AutoMovieMotionHumanStretching";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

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
          const spec = stage.neckSide ?? DEFAULT_NECK_SIDE;
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "stretch",
            location: { file: "packages/motions/src/executable/cases/feature/stretchFeatures.ts", line: 25, column: 9 },
            ...AutoMovieMotionHumanStretching.stretch({ ...spec, kind: "neckSide", side: "right", hold: 3 }),
          });
        }
        if (kind === "overheadSide") {
          const spec = stage.overheadSide ?? DEFAULT_OVERHEAD_SIDE;
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "stretch",
            location: { file: "packages/motions/src/executable/cases/feature/stretchFeatures.ts", line: 25, column: 9 },
            ...AutoMovieMotionHumanStretching.stretch({ ...spec, kind: "overheadSide", side: "right", hold: 3 }),
          });
        }
        return stage.other?.[kind] ?? defaultOtherStretch(kind);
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

const DEFAULT_NECK_SIDE: NonNullable<IStretchStage["neckSide"]> = {
  share: 0.6,
  enter: 0.6,
  release: 0.6,
};

const DEFAULT_OVERHEAD_SIDE: NonNullable<IStretchStage["overheadSide"]> = {
  share: 0.5,
  shoulder: 165,
  elbow: 10,
  enter: 0.8,
  release: 0.8,
};

function defaultOtherStretch(kind: OtherKind): IMotionFeatureCase["composition"] {
  const location = { file: "packages/motions/src/executable/cases/feature/stretchFeatures.ts", line: 79, column: 5 };
  if (kind === "crossBody") {
    return AutoMovieMotionHumanChain.subject("a").play({
      id: "stretch",
      name: "crossBody",
      location,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "stand" },
        parts: [{ type: "inputs", name: "arms", over: ["base"] }],
        policy: { decisive: "reachEnd" },
      },
      binding: {
        timing: {
          phases: [
            { name: "enter", length: 0.6, fixed: true },
            { name: "reachEnd", length: 3, fixed: true, still: true },
            { name: "release", length: 0.6, fixed: true },
          ],
        },
        operands: { stance: AutoMovieMotionHumanBase.stand() },
        groups: {
          arms: [
            AutoMovieMotionHumanPose.add<string>({
              angles: { rightUpperArm: [75, 55, 0], rightLowerArm: [20, 0, 0], leftUpperArm: [65, -20, 0], leftLowerArm: [85, 0, 0] },
              start: "enter",
              end: "end",
              rise: { start: "enter", end: "reachEnd" },
              fall: { start: "release", end: "end" },
            }),
          ],
        },
      },
    });
  }
  if (kind === "quadriceps" || kind === "tree") {
    const posture: IAutoMovieMotionHumanBase.ISupportKey["posture"] = kind === "quadriceps"
      ? { joints: { rightLowerLeg: { flexion: 135 }, rightUpperArm: { flexion: -20 }, rightLowerArm: { flexion: 45 } } }
      : { joints: { rightUpperLeg: { flexion: 45, abduction: 45 }, rightLowerLeg: { flexion: 110 } } };
    return AutoMovieMotionHumanChain.subject("a").play({
      id: "stretch",
      name: kind,
      location,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "body", operation: "support" },
        parts: [],
        policy: { decisive: "reachEnd" },
      },
      binding: {
        timing: {
          phases: [
            { name: "enter", length: 0.3, fixed: true },
            { name: "lift", length: 0.6, fixed: true },
            { name: "reachEnd", length: 3, fixed: true, still: true },
            { name: "release", length: 0.6, fixed: true },
            { name: "settled", length: 0.3, fixed: true },
          ],
        },
        operands: {
          body: AutoMovieMotionHumanBase.support({
            contacts: [
              { effector: { type: "foot", side: "left" } },
              { effector: { type: "foot", side: "right" }, end: "lift" },
              { effector: { type: "foot", side: "right" }, start: "settled", lift: 0.08 },
            ],
            keys: [
              { time: "reachEnd", posture, stop: true },
              { time: "release", posture, stop: true },
              { time: "settled", posture: "entered", stop: true },
            ],
            ends: "standing",
          }),
        },
      },
    });
  }
  const stepped: IAutoMovieMotionHumanBase.ISupportKey["posture"] =
    kind === "calf"
      ? { pitch: 15, joints: { leftUpperLeg: { flexion: 25 }, leftLowerLeg: { flexion: 25 }, rightLowerLeg: { flexion: 0 } } }
      : kind === "triangle"
        ? { roll: 25, joints: { leftLowerLeg: { flexion: 0 }, rightLowerLeg: { flexion: 0 }, leftUpperArm: { abduction: 90 }, rightUpperArm: { abduction: 90 } } }
        : { joints: { rightUpperLeg: { flexion: 55 }, rightLowerLeg: { flexion: 55 }, leftLowerLeg: { flexion: 0 } } };
  const backTarget = {
    type: "offset",
    of: { type: "site", site: "soleRight" },
    axes: "world",
    transform: { position: { x: 0, y: 0, z: -0.45 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  } as const;
  return AutoMovieMotionHumanChain.subject("a").play({
    id: "stretch",
    name: kind,
    location,
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "input", name: "body", operation: "support" },
      parts: [],
      policy: { decisive: "reachEnd" },
    },
    binding: {
      timing: {
        phases: [
          { name: "enter", length: 0.25, fixed: true },
          { name: "lift", length: 0.45, fixed: true },
          { name: "landed", length: 0.45, fixed: true },
          { name: "reachEnd", length: 3, fixed: true, still: true },
          { name: "release", length: 0.35, fixed: true },
          { name: "gathered", length: 0.45, fixed: true },
          { name: "returned", length: 0.3, fixed: true },
          { name: "settled", length: 0.2, fixed: true },
        ],
      },
      operands: {
        body: AutoMovieMotionHumanBase.support({
          contacts: [
            { effector: { type: "foot", side: "left" } },
            { effector: { type: "foot", side: "right" }, end: "lift" },
            { effector: { type: "foot", side: "right" }, target: backTarget, start: "landed", end: "gathered", lift: 0.08 },
            { effector: { type: "foot", side: "right" }, start: "returned", lift: 0.08 },
          ],
          keys: [
            { time: "reachEnd", posture: stepped, stop: true },
            { time: "release", posture: stepped, stop: true },
            { time: "settled", posture: "entered", stop: true },
          ],
          ends: "standing",
        }),
      },
    },
  });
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
