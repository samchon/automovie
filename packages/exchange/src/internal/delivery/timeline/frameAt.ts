import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { roundoff } from "../../roundoff";

/**
 * Find the frame nearest to a second and whether the second means exactly that frame.
 *
 * A second on a frame grid differs from its frame by rounding alone. The time itself, the
 * product with the rate and the quotient round, so the bound grows with the time.
 *
 * @param operations Rounded operations that made the second.
 * @param magnitude Greatest second that took part in them.
 */
export function frameAt(
  seconds: number,
  rate: IAutoMovieProductionFrameRate,
  operations: number,
  magnitude: number = seconds,
): { frame: number; exact: number; onFrame: boolean } {
  const exact: number = (seconds * rate.numerator) / rate.denominator;
  const frame: number = Math.round(exact);
  const largest: number = (magnitude * rate.numerator) / rate.denominator;
  return {
    frame,
    exact,
    onFrame: Math.abs(exact - frame) <= roundoff(operations + 2, largest),
  };
}
