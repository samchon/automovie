import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotionClock } from "@automovie/interface";

/*
 * Whole cycles of a sine over a window, grown in over the first half cycle
 * and out over the last by minimum-jerk shares, read through the clock's own
 * `linear` (a wave, a pump, a nod).
 * Parameter clock: The clock.
 * Parameter window: The instants the oscillation opens and closes at.
 * Parameter cycles: How many cycles; positive.
 * Returns: The swing in [-1, 1] at seconds since the action's start.
 * On a count that is not positive.
 */
export function prepareMotionClockWave(
  clock: Pick<IAutoMovieMotionClock, "linear">,
  window: readonly [string, string],
  cycles: number,
): (seconds: number) => number {
  if (cycles <= 0)
    throw new Error("A movement repeats a positive whole number of times");
  const from: string = window[0];
  const to: string = window[1];
  const half: number = 1 / (2 * cycles);
  return (seconds: number): number => {
    const u: number = clock.linear(from, to, seconds);
    const grown: number =
      AutoMovieEngineMotionSampling.minimumJerkShare(Math.min(1, u / half)) *
      AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.min(1, (1 - u) / half),
      );
    return grown * Math.sin(2 * Math.PI * cycles * u);
  };
}
