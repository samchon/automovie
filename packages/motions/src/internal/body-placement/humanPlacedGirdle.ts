import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  return AutoMovieEngineVector3.prepareLerp(
    body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!,
    body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!,
  )(0.5);
}
