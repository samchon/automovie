import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { cornerTriangle } from "./cornerTriangle";

/*
 * Twice the signed area of a corner's triangle; positive when convex.
 */
export function turnAt(
  polygon: readonly IAutoMoviePlanarPoint[],
  ring: readonly number[],
  index: number,
): number {
  const [previous, corner, next] = cornerTriangle(polygon, ring, index);
  return (
    (corner.x - previous.x) * (next.y - previous.y) -
    (corner.y - previous.y) * (next.x - previous.x)
  );
}
