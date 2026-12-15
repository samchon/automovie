import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";

/** Expand the squared length of a quadratic vector, in ascending powers. */
export function squaredQuadratic(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): number[] {
  return [
    AutoMovieCoreVector3.dot(a, a),
    2 * AutoMovieCoreVector3.dot(a, b),
    AutoMovieCoreVector3.dot(b, b) + 2 * AutoMovieCoreVector3.dot(a, c),
    2 * AutoMovieCoreVector3.dot(b, c),
    AutoMovieCoreVector3.dot(c, c),
  ];
}
