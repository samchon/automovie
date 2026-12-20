import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { segmentsTouch } from "./segmentsTouch";

export function polygonIsSimple(
  polygon: readonly IAutoMoviePlanarPoint[],
): boolean {
  const count: number = polygon.length;
  for (let left: number = 0; left < count; ++left)
    for (let right: number = left + 1; right < count; ++right) {
      const adjacent: boolean =
        right === left + 1 || (left === 0 && right === count - 1);
      if (adjacent) continue;
      if (
        segmentsTouch(
          polygon[left]!,
          polygon[(left + 1) % count]!,
          polygon[right]!,
          polygon[(right + 1) % count]!,
        )
      )
        return false;
    }
  return true;
}
