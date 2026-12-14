import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A world point in a body frame.
 */
export function localQuadrupedSwingChord(
  point: IAutoMovieVector3,
  frame: IAutoMovieTransform,
): IAutoMovieVector3 {
  return AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(frame.rotation),
    AutoMovieCoreVector3.subtract(point, frame.translation),
  );
}
