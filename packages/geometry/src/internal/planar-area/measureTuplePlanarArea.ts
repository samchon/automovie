import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { sumDoubledArea } from "./sumDoubledArea";

/**
 * Measure a ring of finite XY tuples in a common frame and unit. Ring closure,
 * winding and degeneracy follow {@link measurePlanarArea}.
 */
export function measureTuplePlanarArea(
  points: readonly Readonly<AutoMovieVector2Tuple>[],
): number {
  return sumDoubledArea(points, 0, 1, true);
}
