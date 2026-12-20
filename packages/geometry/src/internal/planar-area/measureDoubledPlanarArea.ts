import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { sumDoubledArea } from "./sumDoubledArea";

/**
 * Measure twice the signed area of a ring in square metres. Ring closure,
 * winding and degeneracy follow {@link measurePlanarArea}.
 */
export function measureDoubledPlanarArea(
  points: readonly IAutoMoviePlanarPoint[],
): number {
  return sumDoubledArea(points, "x", "y");
}
