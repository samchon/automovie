import type { MotionTrajectoryRead } from "./MotionTrajectoryRead";

/*
 * Locate one completed dense interval for the full and quaternion-only readers.
 * Parameter t0: The held left endpoint, seconds.
 * Parameter t1: The held right endpoint, seconds.
 * Parameter steps: Completed forward steps, sorted by their actual start times.
 * Returns: An integration-free reader of raw requested seconds. A held right
 * end or NaN returns undefined.
 */
export function MotionTrajectoryInterval(
  t0: number,
  t1: number,
  steps: readonly MotionTrajectoryRead.IDenseStep[],
): (time: number) => IMotionTrajectoryIntervalResult | undefined {
  return (time: number): IMotionTrajectoryIntervalResult | undefined => {
    if (!(time < t1)) return undefined;
      const at: number = Math.max(t0, time);
      let lo: number = 0;
      let hi: number = steps.length - 1;
      while (lo < hi) {
        const mid: number = (lo + hi + 1) >> 1;
        if (steps[mid]!.t <= at) lo = mid;
        else hi = mid - 1;
      }
      const step: MotionTrajectoryRead.IDenseStep = steps[lo]!;
    return { step, u: (at - step.t) / step.h };
  };
}

export interface IMotionTrajectoryIntervalResult {
  /*
   * The internally borrowed accepted step.
   */
  step: MotionTrajectoryRead.IDenseStep;
  /*
   * The requested time's dimensionless share of that step.
   */
  u: number;
}

