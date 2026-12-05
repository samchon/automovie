import type { IAutoMovieMotionClock } from "@automovie/interface";

import type { IMotionIntervalPrepared } from "../../phase-clock/IMotionIntervalPrepared";

/**
 * A fixed window's uniform and minimum-jerk readers, read through the
 * clock's own `linear` and `progress`, so a clock the author supplies keeps
 * its own timing law.
 * Parameter clock: The clock.
 * Parameter start: The window's opening instant.
 * Parameter end: The window's closing instant.
 * Returns: The readers.
 */
export function prepareMotionClock(
  clock: Pick<IAutoMovieMotionClock, "linear" | "ratio">,
  start: string,
  end: string,
): IMotionIntervalPrepared {
  return {
    linear: clock.linear(start, end),
    progress: clock.ratio(start, end),
  };
}
