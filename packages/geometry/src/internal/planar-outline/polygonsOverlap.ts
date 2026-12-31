import type { IAutoMovieVector2 } from "@automovie/interface";

import { ringsMeet } from "./ringsMeet";

export function polygonsOverlap(
  left: readonly IAutoMovieVector2[],
  right: readonly IAutoMovieVector2[],
): boolean {
  return ringsMeet(left, right, true);
}
