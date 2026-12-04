import { normalizationScale } from "./normalizationScale";
import { dot } from "./dot";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Measure the Euclidean length of a Cartesian vector in its coordinate unit.
 *
 * Ordinary magnitudes use the square root of the dot product with itself.
 * Extreme finite values use a scaled norm to preserve a representable length.
 * The mathematical length itself can exceed the finite numeric range.
 */
export function length(a: IAutoMovieVector3): number {
  return normalizationScale(a) === 0
    ? Math.sqrt(dot(a, a))
    : Math.hypot(a.x, a.y, a.z);
}
