import type { IAutoMoviePatternPoint } from "@automovie/interface";

import { sumDoubledArea } from "../planar-area/sumDoubledArea";

export function patternPolygonArea(
  polygon: readonly IAutoMoviePatternPoint[],
): number {
  return Math.abs(sumDoubledArea(polygon, "u", "v")) / 2;
}
