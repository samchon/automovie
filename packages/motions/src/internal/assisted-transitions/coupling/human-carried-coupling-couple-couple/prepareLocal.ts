import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A world point in a frame, its inverse rotation and its origin given.
 */
export function prepareLocal(
  inverse: IAutoMovieQuaternion,
  origin: IAutoMovieVector3,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(point, origin),
    );
}
