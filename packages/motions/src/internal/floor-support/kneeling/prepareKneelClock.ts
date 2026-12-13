import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type { IAutoMovieMotionClock } from "@automovie/interface";

import type {
  IPrepareKneelClock,
} from "./prepare-kneel-clock/IPrepareKneelClock";
import type {
  IPrepareKneelClockResult,
} from "./prepare-kneel-clock/IPrepareKneelClockResult";

/**
 * Read a phase up to, but excluding, the next phase's start. Coincident
 * marks select the last phase beginning at their exact time.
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
    (phase: T): number => clock.time(phase.name),
  );
  const intervals: ((t: number) => number)[] = phases.map(
    (phase: T, index: number): ((t: number) => number) =>
      clock.linear(phase.name, phases[index + 1]?.name ?? "end"),
  );
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      starts.length,
      (index: number): number => starts[index]!,
    );
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): IPrepareKneelClockResult<T> => {
    const index: number = Math.max(0, after(t) - 1);
    const linear: number = intervals[index]!(t);
    return {
      phase: phases[index]!,
      index,
      u: share(linear),
      linear,
    };
  };
}
