import type { IAutoMovieResolvedSpan } from "@automovie/interface";

/**
 * Whether one cubic over a time that holds a bend in its middle half can miss the curve by more than its tolerance.
 *
 * The cubic has the place and the rate of the curve at both ends. Let the time last `t` seconds, and
 * let the bend leave the share `c` of it behind itself. What the bend adds to a smooth curve is then
 * missed at the share `s` before it by:
 *
 * - `j t s^2 (c (3 - 2 s) - 1 + s)` for a jump `j` of the rate. It is greatest at the bend itself, where
 *   it is `2 c^2 (1 - c)^2 j t`, so at most `j t / 8` for `c = 1 / 2`.
 * - `j t^2 c s^2 (1 - s - 3 c / 2 + c s)` for a jump `j` of the acceleration. It is at most `j t^2 / 62`, for
 *   `c = 0.235` and `s = 0.564`.
 *
 * @param length Seconds between both ends.
 */
export function straysAcross(
  { rate, acceleration }: Pick<IAutoMovieResolvedSpan.IBend, "rate" | "acceleration">,
  length: number,
): boolean {
  return (rate * length) / 8 + (acceleration * length * length) / 62 > 1;
}
