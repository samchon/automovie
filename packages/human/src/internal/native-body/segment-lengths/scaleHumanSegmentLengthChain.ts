import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1SegmentLengths,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { AutoMovieHumanSegmentScaling } from "../../../generation/anatomy/AutoMovieHumanSegmentScaling";
import { humanSegmentScalingChain } from "../../kinematics/segment-scaling/humanSegmentScalingChain";
import { humanSegmentScalingSpread } from "../../kinematics/segment-scaling/humanSegmentScalingSpread";
import type { IHumanExtremityAxes } from "./IHumanExtremityAxes";
import type { IHumanSegmentLengthSpec } from "./IHumanSegmentLengthSpec";
import { computeHumanSegmentLengthRatios } from "./computeHumanSegmentLengthRatios";
import { readHumanExtremityAxes } from "./readHumanExtremityAxes";
import { solveHumanElbowOffsetOnRun } from "./solveHumanElbowOffsetOnRun";
import { standHumanSkeletonChain } from "./standHumanSkeletonChain";

/**
 * Scale an entire skeletal joint chain to match target joint-centre segment
 * lengths while preserving all joint rotations and floor-level ankle standing.
 *
 * Scientific and anatomical basis (`Derived` + `Source`):
 * - Long-bone lengths scale their distal joint offsets uniformly along each
 *   bone vector, except `forearm` (elbow), which slides along the shoulder
 *   turn run via `solveHumanElbowOffsetOnRun` so the armscye frame stays level.
 * - Hand and foot children spread in their metacarpal / sole planes (`Source`:
 *   MakeHuman foot target coupling).
 * - Trunk (`pelvisToThorax`) and neck (`thoraxToHead`) offsets use an optional
 *   injected trunk-length offset/carry transport so thoracic landmarks covary
 *   smoothly rather than shearing a single rigid block.
 * - Finally `standHumanSkeletonChain` shifts the root vertically so the ankle
 *   centre maintains its standing floor height.
 */
export function scaleHumanSegmentLengthChain(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  reference: IAutoMovieHumanF1SegmentLengths.IFields,
  spec: IHumanSegmentLengthSpec,
  base: readonly IAutoMovieHumanSegmentJoint[] = spec.chain,
  trunkOffset?: (
    segment: "thorax" | "head",
    offset: AutoMovieVector3Tuple,
    length: number,
  ) => AutoMovieVector3Tuple,
  trunkCarry?: (
    chain: readonly IAutoMovieHumanSegmentJoint[],
  ) => readonly IAutoMovieHumanSegmentJoint[],
  axes: IHumanExtremityAxes = readHumanExtremityAxes(
    spec.chain,
    spec.points,
    spec.directions,
  ),
): readonly IAutoMovieHumanSegmentJoint[] {
  const k: ReturnType<typeof computeHumanSegmentLengthRatios> =
    computeHumanSegmentLengthRatios(fields, reference, spec.fingers);
  const spreadHand: AutoMovieHumanSegmentScaling.IOffset = {
    type: "offset",
    transform: humanSegmentScalingSpread(
      axes.hand[0],
      axes.hand[1],
      k.handLength,
      k.handBreadth,
    ),
  };
  const spreadFoot: AutoMovieHumanSegmentScaling.IOffset = {
    type: "offset",
    transform: humanSegmentScalingSpread(
      axes.foot[0],
      axes.foot[1],
      k.footLength,
      k.footBreadth,
    ),
  };
  function uniform(ratio: number): AutoMovieHumanSegmentScaling.IUniform {
    return { type: "uniform", ratio };
  }
  function upper(
    ratio: number,
    length: number,
  ): AutoMovieHumanSegmentScaling.IScale {
    return ratio === 1
      ? uniform(1)
      : {
          type: "offset",
          transform: (offset: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
            solveHumanElbowOffsetOnRun(offset, spec.elbowTurnLocal, length),
        };
  }
  function trunk(
    segment: "thorax" | "head",
    ratio: number,
    length: number,
  ): AutoMovieHumanSegmentScaling.IScale {
    if (ratio === 1) return uniform(1);
    if (trunkOffset === undefined) return uniform(ratio);
    return {
      type: "offset",
      transform: (offset: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
        trunkOffset(segment, offset, length),
    };
  }
  const scales: Map<string, AutoMovieHumanSegmentScaling.IScale> = new Map<
    string,
    AutoMovieHumanSegmentScaling.IScale
  >([
    ["forearm", upper(k.upperArm, fields.upperArm)],
    ["hand", uniform(k.forearm)],
    ["tibia", uniform(k.thigh)],
    ["foot", uniform(k.shank)],
    ["thorax", trunk("thorax", k.pelvisToThorax, fields.pelvisToThorax)],
    ["head", trunk("head", k.thoraxToHead, fields.thoraxToHead)],
  ]);

  function fingerBone(name: string): [string, number] | null {
    const [digit, part]: string[] = name.split(".");
    if (
      digit === undefined ||
      part === undefined ||
      !spec.fingers.includes(digit)
    )
      return null;
    if (digit === "thumb")
      return part === "proximal"
        ? [digit, 0]
        : part === "distal"
          ? [digit, 1]
          : null;
    return part === "middle"
      ? [digit, 0]
      : part === "distal"
        ? [digit, 1]
        : null;
  }

  for (const joint of base) {
    const later: [string, number] | null = fingerBone(joint.name);
    const [digit, part]: string[] = joint.name.split(".");
    if (joint.parent === "hand") scales.set(joint.name, spreadHand);
    else if (joint.parent === "foot") scales.set(joint.name, spreadFoot);
    else if (later !== null)
      scales.set(joint.name, uniform(k.phalanges[later[0]]![later[1]]!));
    else if (
      digit !== undefined &&
      spec.toes.includes(digit) &&
      part === "distal"
    )
      scales.set(joint.name, uniform(k.footLength));
  }

  const scaled: readonly IAutoMovieHumanSegmentJoint[] =
    humanSegmentScalingChain(base, scales);
  const carried: readonly IAutoMovieHumanSegmentJoint[] =
    trunkCarry === undefined ? scaled : trunkCarry(scaled);
  return carried === spec.chain
    ? carried
    : standHumanSkeletonChain(carried, spec.referenceAnkleHeightMm);
}
