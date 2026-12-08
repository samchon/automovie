import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { AutoMovieHumanSegmentScaling } from "../../../generation/AutoMovieHumanSegmentScaling";

/**
 * The chain with the named joints' offsets edited. Joints absent from `scales`, or whose edit returns their own offset (a ratio of
 * one), keep their records; with no record changed the given chain itself is returned, so an unchanged person keeps the stored chain's
 * identity and its reference frames.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The offset of the joint at a segment's far end is the segment in its parent's frame; scaling it moves that joint and its descendants by composition.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One pass over the chain.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A named joint the chain lacks, or a nonpositive ratio, is refused; rotations are never touched.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the chain's length.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Unchanged records and the unchanged chain are borrowed.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources A changed result owns one array and the edited records.
 */
export function humanSegmentScalingChain(
  base: readonly IAutoMovieHumanSegmentJoint[],
  scales: ReadonlyMap<string, IScale>,
): readonly IAutoMovieHumanSegmentJoint[] {
  for (const name of scales.keys())
    if (!base.some((joint: IAutoMovieHumanSegmentJoint): boolean => joint.name === name))
      throw new Error("segment scaling names a joint the chain lacks: " + name);
  let changed: boolean = false;
  const out: IAutoMovieHumanSegmentJoint[] = base.map((joint: IAutoMovieHumanSegmentJoint): IAutoMovieHumanSegmentJoint => {
    const scale: IScale | undefined = scales.get(joint.name);
    if (scale === undefined) return joint;
    if (scale.type === "uniform" && scale.ratio <= 0)
      throw new Error(`segment length ratio must be positive: ${joint.name}`);
    if (scale.type === "uniform" && scale.ratio === 1) return joint;
    const offset: AutoMovieVector3Tuple = scale.type === "uniform"
      ? AutoMovieEngineSolidVector.scale(joint.offset, scale.ratio)
      : scale.transform(joint.offset);
    if (offset === joint.offset) return joint;
    changed = true;
    return { ...joint, offset };
  });
  return changed ? out : base;
}

type IScale = AutoMovieHumanSegmentScaling.IScale;
