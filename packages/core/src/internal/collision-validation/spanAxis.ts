import { IAutoMovieVector3 } from "@automovie/interface";

import type { IFloatInterval } from "./IFloatInterval";
import type { ISweepSample } from "./ISweepSample";

/**
 * Enclose the projection of a moving segment using its four corners.
 */
export function spanAxis(
  start: ISweepSample["first"],
  end: ISweepSample["first"],
  axis: keyof IAutoMovieVector3,
): IFloatInterval {
  const a: IFloatInterval = start[0].bounds[axis];
  const b: IFloatInterval = start[1].bounds[axis];
  const c: IFloatInterval = end[0].bounds[axis];
  const d: IFloatInterval = end[1].bounds[axis];
  return {
    low: Math.min(a.low, b.low, c.low, d.low),
    high: Math.max(a.high, b.high, c.high, d.high),
  };
}
