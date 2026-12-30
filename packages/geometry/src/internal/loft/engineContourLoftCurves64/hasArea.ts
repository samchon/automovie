import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { orient2d } from "../../binary64/orient2d";

/** Tell whether a point list spans a plane rather than a point or a line. */
export function hasArea(points: readonly AutoMovieVector3Tuple[]): boolean {
  if (points.length < 3) return false;
  const origin: AutoMovieVector3Tuple = points[0];
  const [ax, ay, az] = origin;
  let at = 1;
  while (at < points.length) {
    const [bx, by, bz] = points[at++]!;
    if (ax === bx && ay === by && az === bz) continue;
    // Earlier points are copies of the origin. Only subsequent points
    // can be off this line, including the third point of a triangle.
    for (; at < points.length; ++at) {
      const [x, y, z] = points[at]!;
      if (
        orient2d(ax, ay, bx, by, x, y) !== 0 ||
        orient2d(ay, az, by, bz, y, z) !== 0 ||
        orient2d(az, ax, bz, bx, z, x) !== 0
      )
        return true;
    }
  }
  return false;
}
