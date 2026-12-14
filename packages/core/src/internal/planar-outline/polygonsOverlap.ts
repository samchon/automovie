import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { pointInPolygon } from "./pointInPolygon";
import { segmentsTouch } from "./segmentsTouch";

export function polygonsOverlap(
  left: readonly IAutoMoviePlanarPoint[],
  right: readonly IAutoMoviePlanarPoint[],
): boolean {
  for (let index: number = 0; index < left.length; ++index)
    for (let other: number = 0; other < right.length; ++other)
      if (
        segmentsTouch(
          left[index]!,
          left[(index + 1) % left.length]!,
          right[other]!,
          right[(other + 1) % right.length]!,
        )
      )
        return true;
  return (
    pointInPolygon(left[0]!, right) === true ||
    pointInPolygon(right[0]!, left) === true
  );
}
