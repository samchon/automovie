import type { IAutoMovieVector3, IAutoMovieMotionHumanFoot } from "@automovie/interface";
import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";

/**
 * The common ankle translation and rigid rotation of a prepared local socket.
 */
export function readHumanFootPointAt(
  local: IAutoMovieVector3,
  foot: IAutoMovieMotionHumanFoot.IPlacement,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    foot.ankle,
    AutoMovieEngineQuaternion.rotateVector(foot.rotation, local),
  );
}
