import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRingCrossingFailure } from "../planar-region/planarRingCrossingFailure";

/** Whether no two sides of a polygon meet but neighbours, at the corner they share. */
export function polygonIsSimple(
  polygon: readonly IAutoMovieVector2[],
): boolean {
  return planarRingCrossingFailure(polygon, "polygon") === null;
}
