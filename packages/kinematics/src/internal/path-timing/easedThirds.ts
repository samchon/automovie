import type { IEasedStep } from "./IEasedStep";

/**
 * The step that belongs to a peak and a first bend.
 *
 * Speed and acceleration are 0 at both ends, the acceleration is 0 at the peak,
 * and the step ends at 1. These four conditions leave the first bend free.
 *
 * @param peak Share at which the step is fastest.
 * @param first The first bend, above 0 and below the peak.
 */
export function easedThirds(peak: number, first: number): IEasedStep {
  const late: number = 1 - first;
  const second: number = (peak * late) / (1 - peak);
  const last: number = 1 - second;
  return {
    bends: [first, second],
    thirds: [
      6 / (first * second),
      (-6 * (late + second)) / (second * late * (second - first)),
      6 / (late * last),
    ],
  };
}
