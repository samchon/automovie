import type { IAutoMovieMotionClock } from "@automovie/interface";

import type { IMotionIntervalPrepared } from "./IMotionIntervalPrepared";

/*
 * A fixed window's uniform and minimum-jerk readers, read through the
 * clock's own `linear` and `progress`, so a clock the author supplies keeps
 * its own timing law.
 * Parameter clock: The clock.
 * Parameter from: The window's opening instant.
 * Parameter to: The window's closing instant.
 * Returns: The readers.
 */
export function prepareMotionClock(
  clock: Pick<IAutoMovieMotionClock, "linear" | "progress">,
  from: string,
  to: string,
): IMotionIntervalPrepared {
  return {
    linear: (seconds: number): number => clock.linear(from, to, seconds),
    progress: (seconds: number): number => clock.progress(from, to, seconds),
  };
}
