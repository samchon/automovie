import type { IAutoMovieVector3 } from "@automovie/interface";

import { delaunayVolumeImplementation } from "./delaunayVolumeImplementation";

/**
 * A tetrahedron's indices ordered to a positive volume.
 * Parameter points: The points.
 * Parameter t: The tetrahedron.
 * Returns: The same corners, the first two swapped when the volume is
 * negative.
 */
export function orientDelaunayTetrahedronImplementation(
  points: readonly IAutoMovieVector3[],
  t: [number, number, number, number],
): [number, number, number, number] {
  return delaunayVolumeImplementation(points, t) >= 0
    ? t
    : [t[1], t[0], t[2], t[3]];
}
