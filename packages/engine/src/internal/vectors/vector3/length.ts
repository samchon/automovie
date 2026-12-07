import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "./dot";
import { normalizationScale } from "./normalizationScale";

/**
 * Measure a vector's Euclidean length.
 *
 * Extreme components take a scaled norm, so only a length beyond the binary64
 * range is `Infinity`.
 */
export function length(a: IAutoMovieVector3): number {
  return normalizationScale(a) === 0
    ? Math.sqrt(dot(a, a))
    : Math.hypot(a.x, a.y, a.z);
}
