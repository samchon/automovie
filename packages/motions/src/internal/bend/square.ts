import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A direction made square to a unit axis, unit length.
 */
export function square(
  direction: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      direction,
      AutoMovieEngineVector3.scale(
        axis,
        AutoMovieEngineVector3.dot(direction, axis),
      ),
    ),
  );
}
