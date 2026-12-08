import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    AutoMovieEngineQuaternion.inverse(heading);
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, root),
    );
}
