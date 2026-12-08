import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Expand the squared length of a quadratic vector, in ascending powers. */
export function squaredQuadratic(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): number[] {
  return [
    AutoMovieEngineVector3.dot(a, a),
    2 * AutoMovieEngineVector3.dot(a, b),
    AutoMovieEngineVector3.dot(b, b) + 2 * AutoMovieEngineVector3.dot(a, c),
    2 * AutoMovieEngineVector3.dot(b, c),
    AutoMovieEngineVector3.dot(c, c),
  ];
}
