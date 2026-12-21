import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { AutoMovieHumanSegmentScaling } from "../../../generation/anatomy/AutoMovieHumanSegmentScaling";

/**
 * The chain with the named joints' offsets edited. Joints absent from `scales`, or whose edit returns their own offset (a ratio of
 * one), keep their records; with no record changed the given chain itself is returned, so an unchanged person keeps the stored chain's
 * identity and its reference frames.
 */
export function humanSegmentScalingChain(
  base: readonly IAutoMovieHumanSegmentJoint[],
  scales: ReadonlyMap<string, IScale>,
): readonly IAutoMovieHumanSegmentJoint[] {
  for (const name of scales.keys())
    if (
      !base.some((joint: IAutoMovieHumanSegmentJoint): boolean => joint.name === name)
    )
      throw new Error("segment scaling names a joint the chain lacks: " + name);
  let changed: boolean = false;
  const out: IAutoMovieHumanSegmentJoint[] = base.map((
    joint: IAutoMovieHumanSegmentJoint,
  ): IAutoMovieHumanSegmentJoint => {
    const scale: IScale | undefined = scales.get(joint.name);
    if (scale === undefined) return joint;
    let offset: AutoMovieVector3Tuple;
    if (scale.type === "uniform") {
      const ratio: number = scale.ratio;
      if (ratio <= 0)
        throw new Error(`segment length ratio must be positive: ${joint.name}`);
      if (ratio === 1) return joint;
      offset = AutoMovieGeometrySolidVector.scale(joint.offset, ratio);
    } else offset = scale.transform(joint.offset);
    // Detects arithmetic overflow in scaled segment offset.
    if (
      Math.abs(offset[0]) === Infinity ||
      Math.abs(offset[1]) === Infinity ||
      Math.abs(offset[2]) === Infinity
    )
      throw new Error(`segment offset must be finite: ${joint.name}`);
    if (offset === joint.offset) return joint;
    changed = true;
    return { ...joint, offset };
  });
  return changed ? out : base;
}

type IScale = AutoMovieHumanSegmentScaling.IScale;
