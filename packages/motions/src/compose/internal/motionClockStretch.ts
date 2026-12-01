import type { IAutoMovieMotionClock, IAutoMovieMotionClockInstant } from "@automovie/interface";

import { motionClock } from "./motionClock";
import { MOTION_CLOCK_START } from "./MOTION_CLOCK_START";

/*
 * A clock with each of its spans stretched by a factor of its own. A span
 * runs from one instant to the next in time order and is named by the instant
 * that opens it; the first span is opened by `start`.
 * Parameter clock: The clock.
 * Parameter factor: The factor of the span an instant opens; positive.
 * Returns: The stretched clock, with the same instant names.
 * On a factor that is not positive.
 */
export function motionClockStretch(
  clock: IAutoMovieMotionClock,
  factor: (opening: string) => number,
): IAutoMovieMotionClock {
  const instants: IAutoMovieMotionClockInstant[] = [];
  let opening: string = MOTION_CLOCK_START;
  let before: number = 0;
  let seconds: number = 0;
  function advance(until: number): void {
    const f: number = factor(opening);
    if (f <= 0)
      throw new Error(
        `The span "${opening}" opens is stretched by a positive factor`,
      );
    seconds += f * (until - before);
    before = until;
  }
  for (const instant of clock.instants) {
    advance(instant.seconds);
    instants.push({ name: instant.name, seconds });
    opening = instant.name;
  }
  advance(clock.duration);
  return motionClock(seconds, instants);
}
