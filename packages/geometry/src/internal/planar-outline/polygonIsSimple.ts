import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { segmentsMeet } from "./segmentsMeet";

export function polygonIsSimple(
  polygon: readonly IAutoMovieVector2[],
): boolean {
  const count: number = polygon.length;
  const rounding: number = planarRounding(polygon, "x", "y");
  for (let left: number = 0; left < count; ++left)
    for (let right: number = left + 1; right < count; ++right) {
      const adjacent: boolean =
        right === left + 1 || (left === 0 && right === count - 1);
      if (adjacent) continue;
      if (
        segmentsMeet(
          polygon[left]!,
          polygon[(left + 1) % count]!,
          polygon[right]!,
          polygon[(right + 1) % count]!,
          rounding,
        ) !== null
      )
        return false;
    }
  return true;
}
