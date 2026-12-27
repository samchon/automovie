import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMovement } from "../leg-solving/IMovement";

/**
 * Let the curves of a root lead it over a time in the axes of the world.
 *
 * The last entry over a time says its axes. So one that is there already serves only where none behind it
 * lies in the axes of a bearer.
 *
 * @returns The entries with the new one, or the same ones where they say it already.
 */
export function leadInWorld(
  led: readonly IMovement.ILed[],
  body: number,
  interval: IAutoMovieMotionInterval,
): readonly IMovement.ILed[] {
  const covering: number = led.map((one) =>
    one.body === body && one.in === undefined && one.interval.start <= interval.start && interval.end <= one.interval.end).lastIndexOf(true);
  const isSaid: boolean = covering >= 0 && !led.slice(covering + 1).some((
    one,
  ) =>
    one.body === body && one.in === "bearer" && one.interval.start < interval.end && interval.start < one.interval.end);
  return isSaid ? led : [...led, { body, interval }];
}
