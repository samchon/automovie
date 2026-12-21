import type { IAutoMovieVector3 } from "@automovie/interface";

import { orient3d } from "../../binary64/orient3d";

/**
 * A tetrahedron's indices ordered to a positive right-hand volume.
 *
 * Uses exact adaptive-precision `orient3d` where
 * `delaunayVolume(a, b, c, d) = -orient3d(a, b, c, d)`, so `orient3d <= 0`
 * indicates non-negative volume.
 *
 * Parameter points: The points.
 * Parameter t: The tetrahedron.
 * Returns: The same corners, the first two swapped when the exact volume is
 * negative.
 */
export function orientDelaunayTetrahedronImplementation(
  points: readonly IAutoMovieVector3[],
  t: [number, number, number, number],
): [number, number, number, number] {
  const a: IAutoMovieVector3 = points[t[0]]!;
  const b: IAutoMovieVector3 = points[t[1]]!;
  const c: IAutoMovieVector3 = points[t[2]]!;
  const d: IAutoMovieVector3 = points[t[3]]!;
  return orient3d(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z) <= 0
    ? t
    : [t[1], t[0], t[2], t[3]];
}
