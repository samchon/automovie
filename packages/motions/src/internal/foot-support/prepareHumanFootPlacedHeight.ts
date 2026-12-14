import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The exact original rigid point height, omitting only unread X/Z outputs.
 */
export function prepareHumanFootPlacedHeight(
  local: IAutoMovieVector3,
): (foot: IAutoMovieMotionHumanFoot.IPlacement) => number {
  return (foot: IAutoMovieMotionHumanFoot.IPlacement): number =>
    foot.ankle.y + AutoMovieCoreQuaternion.rotateVectorY(foot.rotation, local);
}
