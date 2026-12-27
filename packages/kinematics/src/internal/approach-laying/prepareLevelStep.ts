import type { IUnitStep } from "./IUnitStep";
import { completeStep } from "./completeStep";

/**
 * Write the step from rest to rest that needs the least acceleration for a greatest speed.
 *
 * The speed rises evenly, stays where it may not rise further, and falls evenly. Without a stay it is
 * twice the mean one at the peak.
 *
 * @param peak Share of the time at which it is fastest, or at which a stay divides as both ramps do.
 * @param greatest The greatest speed over the mean one, above 1 and at most 2.
 *
 * @reference [Hauser and Ng-Thow-Hing](https://motion.cs.illinois.edu/papers/icra10-smoothing.pdf#page=4):
 *   interpolation of the least acceleration in a fixed time, here between two rests.
 */
export function prepareLevelStep(peak: number, greatest: number): IUnitStep {
  // Both ramps together, so that the way below the speed is 1.
  const ramps: number = 2 * (1 - 1 / greatest);
  const [times, rates]: readonly [Float64Array, readonly number[]] = ramps < 1
    ? [Float64Array.of(0, peak * ramps, 1 - (1 - peak) * ramps, 1), [0, greatest, greatest, 0]]
    // A step has three pieces, so the rise is written as two.
    : [Float64Array.of(0, peak / 2, peak, 1), [0, 1, 2, 0]];
  const coefficients: Float64Array = new Float64Array(12);
  let value: number = 0;
  for (let piece: number = 0; piece < 3; ++piece) {
    const u: number = times[piece + 1]! - times[piece]!;
    const [from, to]: readonly [number, number] = [
      rates[piece]!,
      rates[piece + 1]!,
    ];
    coefficients.set([value, from, (to - from) / (2 * u), 0], 4 * piece);
    value += ((from + to) * u) / 2;
  }
  return completeStep(peak, times, coefficients);
}
