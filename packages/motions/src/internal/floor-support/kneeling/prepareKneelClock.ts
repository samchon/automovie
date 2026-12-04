import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type { IAutoMovieMotionClock } from "@automovie/interface";

import { prepareMotionClock } from "../../../compose/internal/prepareMotionClock";

/*
 * Prepare the kneel's phase-start lookup while retaining the same eased
 * progress and its existing 1 ns phase-selection allowance.
 * Parameter clock: The unchanged phase clock.
 * Parameter phases: Ordered records whose names exist on that clock.
 * Returns: The active original phase, its index, its minimum-jerk progress `u`
 * and its linear progress `linear` (the share of the phase's time, on which a
 * swinging foot's lift is timed).
 */
export function prepareKneelClock<T extends IPrepareKneelClock>(
  clock: IAutoMovieMotionClock,
  phases: readonly T[],
): (t: number) => IPrepareKneelClockResult<T> {
  const starts: number[] = phases.map(
    (phase: T): number => clock.time(phase.name) - 1e-9,
  );
  // Each phase with its own interval, so one index reads both.
  const entries: { phase: T; interval: ReturnType<typeof prepareMotionClock> }[] =
    phases.map(
      (
        phase: T,
        index: number,
      ): { phase: T; interval: ReturnType<typeof prepareMotionClock> } => ({
        phase,
        interval: prepareMotionClock(
          clock,
          phase.name,
          index + 1 < phases.length ? phases[index + 1]!.name : "end",
        ),
      }),
    );
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      starts.length,
      (index: number): number => starts[index]!,
    );
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): { phase: T; index: number; u: number; linear: number } => {
    const index: number = Math.max(0, after(t) - 1);
    const entry: (typeof entries)[number] = entries[index]!;
    const linear: number = entry.interval.linear(t);
    return {
      phase: entry.phase,
      index,
      u: share(linear),
      linear,
    };
  };
}

/*
 * The record of `IPrepareKneelClock`'s site.
 */
type IPrepareKneelClock = { name: string };

interface IPrepareKneelClockResult<T extends IPrepareKneelClock> {
  phase: T;
  index: number;
  u: number;
  linear: number;
}
