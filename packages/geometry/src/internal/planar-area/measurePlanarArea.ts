import type { IAutoMovieVector2 } from "@automovie/interface";

import { measureDoubledPlanarArea } from "./measureDoubledPlanarArea";

/** Measure a ring in square metres. The last corner joins the first. */
export function measurePlanarArea(
  points: readonly IAutoMovieVector2[],
): number {
  return measureDoubledPlanarArea(points) / 2;
}
