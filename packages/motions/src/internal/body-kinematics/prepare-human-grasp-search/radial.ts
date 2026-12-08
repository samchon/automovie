import { AutoMovieEngineVector3 } from "@automovie/engine";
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
    ? AutoMovieEngineVector3.subtract(
        from,
        AutoMovieEngineVector3.scale(
          line,
          AutoMovieEngineVector3.dot(from, line) / span,
        ),
      )
    : from;
}
