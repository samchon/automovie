import type { IAutoMoviePatternPoint } from "@automovie/interface";

import type { IProjectionInterval } from "./IProjectionInterval";

/*
 * The interval a polygon's corners cover along one unit axis.
 */
export function project(
  polygon: readonly IAutoMoviePatternPoint[],
  axis: IAutoMoviePatternPoint,
): IProjectionInterval {
  let min: number = Number.POSITIVE_INFINITY;
  let max: number = Number.NEGATIVE_INFINITY;
  for (const point of polygon) {
    const value: number = point.u * axis.u + point.v * axis.v;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return { min, max };
}
