import type { IAutoMovieMotionClock } from "@automovie/interface";

/*
 * How far a touch's arm is from its entry angles to its goal at a second: the
 * clock's envelope, rising from `start` to `ready` and falling from `relax` to
 * `end`.
 * Parameter clock: The touch's clock.
 * Returns: A weight in [0, 1] at seconds since the action's start.
 */
export function prepareTouchEnvelope(
  clock: IAutoMovieMotionClock,
): (t: number) => number {
  return clock.envelope(["start", "ready"], ["relax", "end"]);
}
