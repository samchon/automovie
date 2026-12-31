import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ICubicRange } from "./ICubicRange";
import { cubicRange } from "./cubicRange";

/**
 * Compute the maximum absolute deviation of any component of a staged cubic curve from its
 * initial value across every piece `[0, times[i+1] - times[i]]` and repeat pass.
 *
 * Uses exact analytic extrema (`cubicRange`) rather than sampling or raw coefficient bounds.
 */
export function stagedCurveVariation(curve: IAutoMovieStagedCurve): number {
  const { width, times, coefficients, repeats, terminal } = curve;
  const pieces: number = times.length - 1;
  if (width <= 0 || pieces <= 0) return 0;
  const passes: number = repeats !== undefined && repeats.count > 1
    ? repeats.count - 1
    : 0;
  let greatest: number = 0;
  for (let c: number = 0; c < width; ++c) {
    const start: number = coefficients[4 * c]!;
    let minVal: number = start;
    let maxVal: number = start;
    for (let piece: number = 0; piece < pieces; ++piece) {
      const seconds: number = times[piece + 1]! - times[piece]!;
      const at: number = 4 * (width * piece + c);
      const range: ICubicRange = cubicRange(coefficients, at, 0, seconds, 0);
      if (range.least < minVal) minVal = range.least;
      if (range.greatest > maxVal) maxVal = range.greatest;
    }
    const shift: number = passes * (repeats?.rise[c] ?? 0);
    if (passes > 0) {
      if (minVal + shift < minVal) minVal += shift;
      if (maxVal + shift > maxVal) maxVal += shift;
    }
    if (terminal) {
      const held: number = terminal[c]! + shift;
      minVal = Math.min(minVal, held);
      maxVal = Math.max(maxVal, held);
    }
    const delta: number = Math.max(
      Math.abs(minVal - start),
      Math.abs(maxVal - start),
    );
    if (delta > greatest) greatest = delta;
  }
  return greatest;
}
