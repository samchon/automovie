import type { IAutoMovieVector2 } from "@automovie/interface";

import { sumDoubledArea } from "./sumDoubledArea";

/** Measure a ring in square metres. The last corner joins the first. */
export function measurePlanarArea(
  points: readonly IAutoMovieVector2[],
): number {
  return sumDoubledArea(points, "x", "y", true);
}
