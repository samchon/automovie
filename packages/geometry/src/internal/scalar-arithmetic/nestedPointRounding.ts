import type { IAutoMovieVector3 } from "@automovie/interface";

import { nestedCoordinateRounding } from "./nestedCoordinateRounding";

/**
 * Rounding of points that came through nested frames, in the unit of their
 * coordinates. Two of them no farther apart are one place.
 */
export function nestedPointRounding(
  ...points: readonly IAutoMovieVector3[]
): number {
  let reach: number = 0;
  for (const { x, y, z } of points)
    reach = Math.max(reach, Math.abs(x), Math.abs(y), Math.abs(z));
  return nestedCoordinateRounding(reach);
}
