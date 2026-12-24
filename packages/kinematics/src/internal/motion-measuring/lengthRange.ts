import type { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";

import { dotControls } from "./dotControls";

/**
 * The range of the length of a vector whose components are polynomials, widened by how far
 * the true vector can be from it and never below 0.
 */
export function lengthRange(
  vector: readonly (readonly number[])[],
  error: number,
): AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval {
  const square: readonly number[] = dotControls(vector, vector);
  return [
    Math.max(0, Math.sqrt(Math.max(0, Math.min(...square))) - error),
    Math.sqrt(Math.max(0, ...square)) + error,
  ];
}
