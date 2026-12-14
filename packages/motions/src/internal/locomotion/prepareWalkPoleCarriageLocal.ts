import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A world point in a heading's frame from a root.
 */
export function prepareWalkPoleCarriageLocal(
  heading: IAutoMovieQuaternion,
  root: IAutoMovieVector3,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse: IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.inverse(heading);
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(point, root),
    );
}
