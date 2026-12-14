import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The common ankle translation and rigid rotation of a prepared local socket.
 */
export function readHumanFootPointAt(
  local: IAutoMovieVector3,
  foot: IAutoMovieMotionHumanFoot.IPlacement,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    foot.ankle,
    AutoMovieCoreQuaternion.rotateVector(foot.rotation, local),
  );
}
