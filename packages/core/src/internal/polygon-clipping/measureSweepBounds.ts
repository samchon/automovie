import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { IPolygonSweep } from "./IPolygonSweep";

/** Measure the extents of a path with at least one point. */
export function measureSweepBounds(
  path: readonly IAutoMoviePlanarPoint[],
): IPolygonSweep.IBounds {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  for (const { x, y } of path) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return { minX, minY, maxX, maxY };
}
