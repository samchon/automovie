import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The resting midpoint of the two shoulder joints, in the resting body's
 * frame.
 * Parameter body: The body.
 * Returns: The point `root` takes as a pivot.
 */
export function humanPlacedGirdle(
  body: Pick<IAutoMovieMotionHumanBody, "rest">,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.prepareLerp(
    body.rest[AutoMovieCoreBoneIndex.leftUpperArm]!,
    body.rest[AutoMovieCoreBoneIndex.rightUpperArm]!,
  )(0.5);
}
