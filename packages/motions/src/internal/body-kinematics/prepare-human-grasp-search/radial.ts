import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An offset less its part along a line; the offset itself for a line of no
 * length.
 */
export function radial(
  from: IAutoMovieVector3,
  line: IAutoMovieVector3,
  span: number,
): IAutoMovieVector3 {
  return span > 0
    ? AutoMovieCoreVector3.subtract(
        from,
        AutoMovieCoreVector3.scale(
          line,
          AutoMovieCoreVector3.dot(from, line) / span,
        ),
      )
    : from;
}
