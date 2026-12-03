import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";
import type { MotionTrajectoryRead } from "./MotionTrajectoryRead";

/*
 * Locate one completed dense interval for the full and quaternion-only readers.
 * Parameter t0: The held left endpoint, seconds.
 * Parameter t1: The held right endpoint, seconds.
 * Parameter steps: Completed forward steps, sorted by their actual start times.
 * Returns: An integration-free reader of `t` seconds. A held right
 * end or NaN returns undefined.
 */
export function prepareMotionTrajectoryInterval(
  t0: number,
  t1: number,
  steps: readonly MotionTrajectoryRead.IDenseStep[],
): (t: number) => prepareMotionTrajectoryInterval.IMotionTrajectoryIntervalResult | undefined {
  // A segment per step: the last key is only its end.
  const locate: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      steps.length + 1,
      (index: number): number => steps[index]!.time,
      "next",
    );
  return (t: number): prepareMotionTrajectoryInterval.IMotionTrajectoryIntervalResult | undefined => {
    if (!(t < t1)) return undefined;
    const held: number = Math.max(t0, t);
    const index: number = locate(held);
    const step: MotionTrajectoryRead.IDenseStep = steps[index]!;
    return { index, u: (held - step.time) / step.h };
  };
}

export namespace prepareMotionTrajectoryInterval {
  export interface IMotionTrajectoryIntervalResult {
    /*
     * The index of the accepted step.
     */
    index: number;
    /*
     * The requested time inside that step, from 0 at its start to 1 at its end.
     */
    u: number;
  }
}

