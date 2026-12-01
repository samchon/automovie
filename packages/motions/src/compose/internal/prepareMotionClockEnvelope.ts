import type { IAutoMovieMotionClock } from "@automovie/interface";

/*
 * A fixed rise and fall's envelope, read through the clock's own
 * `envelope`, so a clock the author supplies keeps its own timing law.
 * Parameter clock: The clock.
 * Parameter rise: The rise's opening and closing instants.
 * Parameter fall: The fall's opening and closing instants.
 * Returns: The envelope at a second.
 */
export function prepareMotionClockEnvelope(
  clock: Pick<IAutoMovieMotionClock, "envelope">,
  rise: readonly [string, string],
  fall: readonly [string, string],
): (seconds: number) => number {
  return (seconds: number): number => clock.envelope(rise, fall, seconds);
}
