import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A direction made square to a unit axis, unit length.
 */
export function square(
  direction: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.subtract(
      direction,
      AutoMovieCoreVector3.scale(
        axis,
        AutoMovieCoreVector3.dot(direction, axis),
      ),
    ),
  );
}
