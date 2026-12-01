import type { IAutoMovieMotionClock, IAutoMovieMotionClockInstant } from "@automovie/interface";

import { motionClock } from "./motionClock";
import { MOTION_CLOCK_START } from "./MOTION_CLOCK_START";

/*
 * A clock with each of its spans stretched by a factor of its own. A span
 * runs from one instant to the next in time order and is named by the instant
 * that opens it; the first span is opened by `start`.
 * Parameter clock: The clock.
 * Parameter factors: Each span's factor, in time order; positive.
 * Returns: The stretched clock, with the same instant names.
 * On a factor that is not positive.
 */
export function motionClockStretch(
  clock: IAutoMovieMotionClock,
  factors: readonly number[],
): IAutoMovieMotionClock {
  function span(
    opening: string,
    start: number,
    end: number,
    f: number,
  ): number {
    if (f <= 0)
      throw new Error(
        `The span "${opening}" opens is stretched by a positive factor`,
      );
    return f * (end - start);
  }
  const instants: IAutoMovieMotionClockInstant[] = [];
  let opener: IAutoMovieMotionClockInstant = {
    name: MOTION_CLOCK_START,
    seconds: 0,
  };
  let time: number = 0;
  for (const [k, instant] of clock.instants.entries()) {
    time += span(opener.name, opener.seconds, instant.seconds, factors[k]!);
    instants.push({ name: instant.name, seconds: time });
    opener = instant;
  }
  return motionClock(
    time +
      span(
        opener.name,
        opener.seconds,
        clock.duration,
        factors[clock.instants.length]!,
      ),
    instants,
  );
}
