import type { IAutoMovieVector2 } from "@automovie/interface";

import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";

/**
 * Classify a point left, right or on a directed line as 1, -1 or 0, for the very
 * coordinates that are given. `planarSide` allows for their rounding.
 */
export function exactPlanarSide(
  from: IAutoMovieVector2,
  to: IAutoMovieVector2,
  point: IAutoMovieVector2,
): number {
  return orientSolidChart([from.x, from.y], [to.x, to.y], [point.x, point.y]);
}
