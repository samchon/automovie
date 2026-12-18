import { prepareFirstAtOrAfter } from "../keyframes/keyframeSearch/prepareFirstAtOrAfter";
import type { IStepPlannerSample } from "./IStepPlannerSample";

/**
 * Prepare a limb's stride table.
 *
 * Keeps the first upper bound and the existing interpolation order.
 */
export function prepareStepPlannerStride(
  samples: readonly IStepPlannerSample[],
): (speed: number) => number {
  const intervals = samples.slice(1).map((high, index) => {
    const low = samples[index]!;
    return {
      length: low.length,
      speed: low.speed,
      rise: high.length - low.length,
      run: high.speed - low.speed,
    };
  });
  const firstAtOrAfter: (speed: number) => number = prepareFirstAtOrAfter(
    samples.length,
    (index: number): number => samples[index]!.speed,
  );
  return (speed: number): number => {
    const upper: number = firstAtOrAfter(speed);
    if (upper === 0) return samples[0]!.length;
    if (upper === samples.length) return samples[upper - 1]!.length;
    const span = intervals[upper - 1]!;
    return span.length + (span.rise * (speed - span.speed)) / span.run;
  };
}
