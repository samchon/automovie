import type { IAutoMovieVector2 } from "@automovie/interface";

import { placeInRing } from "./placeInRing";
import { ringsMeet } from "./ringsMeet";

export function polygonsOverlap(
  left: readonly IAutoMovieVector2[],
  right: readonly IAutoMovieVector2[],
): boolean {
  // Rings that do not meet lie apart, or one holds every corner of the other.
  return ringsMeet(left, right) ||
    placeInRing(left[0]!, right) > 0 ||
    placeInRing(right[0]!, left) > 0;
}
