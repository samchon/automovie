import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { cornerTriangle } from "./cornerTriangle";
import { inTriangle } from "./inTriangle";

/*
 * How many other ring corners lie in or on a corner's triangle.
 */
export function coverAt(
  polygon: readonly IAutoMoviePlanarPoint[],
  ring: readonly number[],
  index: number,
): number {
  const triangle: [
    IAutoMoviePlanarPoint,
    IAutoMoviePlanarPoint,
    IAutoMoviePlanarPoint,
  ] = cornerTriangle(polygon, ring, index);
  const size: number = ring.length;
  let count: number = 0;
  for (let other: number = 0; other < size; ++other) {
    if (
      other === index ||
      other === (index + size - 1) % size ||
      other === (index + 1) % size
    )
      continue;
    if (inTriangle(polygon[ring[other]!]!, ...triangle)) ++count;
  }
  return count;
}
