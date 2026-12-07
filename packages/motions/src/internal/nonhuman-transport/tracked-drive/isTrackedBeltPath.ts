import type { IAutoMovieVector3 } from "@automovie/interface";

import { TRACKED_GEOMETRY_EPSILON } from "./TRACKED_GEOMETRY_EPSILON";

/**
 * Whether a closed path lies in the belt plane `x` and runs forward on top:
 * at least three vertices and a positive signed YZ area (the shoelace
 * formula), so its upper run travels toward +Z.
 */
export function isTrackedBeltPath(
  path: readonly IAutoMovieVector3[],
  x: number,
): boolean {
  let area: number = 0;
  for (let i = 0; i < path.length; ++i) {
    const from: IAutoMovieVector3 = path[i]!;
    const to: IAutoMovieVector3 = path[(i + 1) % path.length]!;
    if (Math.abs(from.x - x) > TRACKED_GEOMETRY_EPSILON) return false;
    area += from.y * to.z - from.z * to.y;
  }
  return path.length >= 3 && area > 0;
}
