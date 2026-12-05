import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A point of the seat's initial frame carried to the footrest's frame: the
 * footrest's place plus the turn of the footrest since the start applied to its
 * offset from the starting foothold.
 */
export function placed(
  value: IAutoMovieVector3,
  rest: IAutoMovieVector3,
  foothold: IAutoMovieVector3,
  delta: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    rest,
    AutoMovieEngineQuaternion.rotateVector(
      delta,
      AutoMovieEngineVector3.subtract(value, foothold),
    ),
  );
}
