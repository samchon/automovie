import { AutoMovieEngineQuaternion } from "@automovie/engine";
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
    foot.ankle.y + AutoMovieEngineQuaternion.rotateVectorY(foot.rotation, local);
}
