import type {
  IAutoMovieProjectionIntervals,
  IAutoMovieVector3,
} from "@automovie/interface";

import { measureProjectionIntervals } from "./measureProjectionIntervals";
import { projectionSeparationGap } from "./projectionSeparationGap";

/**
 * Bound convex-hull separation along a stored direction in metres.
 *
 * Overlapping intervals and a zero direction yield zero, leaving separation unresolved.
 */
export function boundProjectionSeparation(
  a: readonly IAutoMovieVector3[],
  b: readonly IAutoMovieVector3[],
  raw: IAutoMovieVector3,
): number {
  if (a.length === 0 || b.length === 0)
    throw new Error(
      "Projection separation requires nonempty vertices and direction.",
    );
  const measured: IAutoMovieProjectionIntervals = measureProjectionIntervals(
    a.concat(b),
    raw,
    a[0],
  );
  if (measured.normUpper === 0) return 0;
  let leftLow: number = Infinity;
  let leftHigh: number = -Infinity;
  let rightLow: number = Infinity;
  let rightHigh: number = -Infinity;
  measured.intervals.forEach(
    ([low, high]: [number, number], index: number): void => {
      if (index < a.length) {
        leftLow = Math.min(leftLow, low);
        leftHigh = Math.max(leftHigh, high);
      } else {
        rightLow = Math.min(rightLow, low);
        rightHigh = Math.max(rightHigh, high);
      }
    },
  );
  return projectionSeparationGap(
    leftLow,
    leftHigh,
    rightLow,
    rightHigh,
    measured.normUpper,
  );
}
