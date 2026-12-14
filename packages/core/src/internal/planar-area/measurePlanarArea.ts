import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { measureDoubledPlanarArea } from "./measureDoubledPlanarArea";

/** Measure a ring in square metres. The last corner joins the first. */
export function measurePlanarArea(
  points: readonly IAutoMoviePlanarPoint[],
): number {
  return measureDoubledPlanarArea(points) / 2;
}
