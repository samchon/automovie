import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "@automovie/geometry";

/** Expand the squared length of a quadratic vector, in ascending powers. */
export function squaredQuadratic(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): number[] {
  return [
    AutoMovieGeometryVector3.dot(a, a),
    2 * AutoMovieGeometryVector3.dot(a, b),
    AutoMovieGeometryVector3.dot(b, b) + 2 * AutoMovieGeometryVector3.dot(a, c),
    2 * AutoMovieGeometryVector3.dot(b, c),
    AutoMovieGeometryVector3.dot(c, c),
  ];
}
