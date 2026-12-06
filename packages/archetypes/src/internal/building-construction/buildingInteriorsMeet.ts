import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { buildingTriangle } from "./buildingTriangle";
import type { IBuildingPlansRegion } from "./IBuildingPlansRegion";
import { separatedBuildingTriangles } from "./separatedBuildingTriangles";

/**
 * Which two plan interiors share area rather than only an edge or vertex.
 */
export function buildingInteriorsMeet(
  a: IBuildingPlansRegion,
  b: IBuildingPlansRegion,
): boolean {
  if (
    a.bounds[0] >= b.bounds[2] ||
    b.bounds[0] >= a.bounds[2] ||
    a.bounds[1] >= b.bounds[3] ||
    b.bounds[1] >= a.bounds[3]
  )
    return false;
  for (let i: number = 0; i < a.region.triangles.length; i += 3) {
    const first: readonly IAutoMovieProfilePoint[] = buildingTriangle(
      a.region,
      i,
    );
    for (let j: number = 0; j < b.region.triangles.length; j += 3) {
      const second: readonly IAutoMovieProfilePoint[] = buildingTriangle(
        b.region,
        j,
      );
      if (
        !separatedBuildingTriangles(first, second) &&
        !separatedBuildingTriangles(second, first)
      )
        return true;
    }
  }
  return false;
}
