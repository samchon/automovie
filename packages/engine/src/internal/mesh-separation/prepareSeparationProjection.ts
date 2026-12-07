import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISeparationProjection } from "./ISeparationProjection";
import { measureProjectionInterval } from "./measureProjectionInterval";
import { measureProjectionNormUpper } from "./measureProjectionNormUpper";

/** Reduce query-side projections for a coordinate axis once per walk. */
export function prepareSeparationProjection(
  points: readonly IAutoMovieVector3[],
  origin: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): ISeparationProjection {
  const normUpper: number = measureProjectionNormUpper(direction);
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const point of points) {
    const interval: [number, number] = measureProjectionInterval(
      point,
      direction,
      origin,
    );
    low = Math.min(low, interval[0]);
    high = Math.max(high, interval[1]);
  }
  return { low, high, normUpper };
}
