import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type { IAutoMovieMotionClock } from "@automovie/interface";

import { MOTION_TIME_RESOLUTION } from "./MOTION_TIME_RESOLUTION";

/**
 * Progress of a movement that passes a point at speed: a minimum-jerk
 * movement from `from` to `to` scaled so it is 1 at `at`, the instant the
 * point is passed, and more than 1 after it. When `to` is at `at` the
 * movement is arrested at its peak speed (a fist met by a body): it is the
 * first half of a minimum-jerk movement, and stays 1 from then on.
 * Parameter clock: The clock.
 * Parameter window: The instants the movement starts, passes the point and ends
 * at.
 * Returns: At seconds since the action's start, 0 until the start, 1 at the
 * point, the overshoot's share after it.
 */
export function prepareMotionClockThrough(
  clock: IAutoMovieMotionClock,
  window: readonly [string, string, string],
): (t: number) => number {
  const a: number = clock.time(window[0]);
  const b: number = clock.time(window[1]);
  const c: number = clock.time(window[2]);
  if (b - a < 1e-12) return (t: number): number => (t >= b ? 1 : 0);
  const arrested: boolean = c - b < MOTION_TIME_RESOLUTION;
  const k: number = arrested ? 0.5 : (b - a) / (c - a);
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const passed: number = share(k);
  const before: (t: number) => number = clock.linear(window[0], window[1]);
  const after: (t: number) => number = clock.linear(window[1], window[2]);
  return (t: number): number => {
    const u: number =
      t <= b || arrested ? k * before(t) : k + (1 - k) * after(t);
    return share(u) / passed;
  };
}
