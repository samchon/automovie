import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

/** A share of the joint's own range; a negative share goes the other way. */
export function rangeShare(
  share: number,
): IAutoMovieMotionHumanPose.IRangeShare {
  return { type: "jointRange", share };
}
