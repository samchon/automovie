import type {
  IAutoMovieProfilePoint,
  IAutoMovieRegionTriangulation,
} from "@automovie/interface";

import { buildingTriangle } from "./buildingTriangle";

/**
 * Return the centroid of the largest admitted triangle, strictly in the plan
 * region.
 */
export function largestBuildingTriangleCenter(
  region: IAutoMovieRegionTriangulation,
): IAutoMovieProfilePoint {
  let largest: number = -Infinity;
  let center: IAutoMovieProfilePoint = { x: 0, y: 0 };
  for (let i: number = 0; i < region.triangles.length; i += 3) {
    const [a, b, c] = buildingTriangle(region, i);
    const area: number = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    if (area > largest) {
      largest = area;
      center = {
        x: a.x + (b.x - a.x + c.x - a.x) / 3,
        y: a.y + (b.y - a.y + c.y - a.y) / 3,
      };
    }
  }
  return center;
}
