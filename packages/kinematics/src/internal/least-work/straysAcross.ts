import type { IAutoMovieResolvedSpan } from "@automovie/interface";

/** The smaller root of 1 − 5c + 3c², where the acceleration error is greatest. */
const PEAK: number = (5 - Math.sqrt(13)) / 6;

/** Error per unit jump of acceleration over one second. */
function accelerationShare(c: number): number {
  const left: number = 1 - 1.5 * c;
  return (4 * c * left * left * left) / (27 * (1 - c) * (1 - c));
}

const MOST: number = accelerationShare(PEAK);

/**
 * Whether one cubic over a time that holds a bend can miss the curve by more than its tolerance.
 *
 * The cubic has the place and the rate of the curve at both ends. Let the time last `t` seconds, and
 * let the bend leave the share `c` of it behind itself, at most a half. The other half is its mirror.
 * What the bend adds to a smooth curve is then missed at the share `s` before it by:
 *
 * - `j t s^2 (c (3 - 2 s) - 1 + s)` for a jump `j` of the rate. At the bend itself it is `2 c^2 (1 - c)^2 j t`.
 *   Below `c = 1 / 3` it has the other sign before that, greatest at `s = 2 (1 - 3 c) / (3 (1 - 2 c))`, where it
 *   is `4 (1 - 3 c)^3 j t / (27 (1 - 2 c)^2)`. Below `c = 0.17` this is the greater one of both, and it is at
 *   most `4 j t / 27`, for a bend right beside the end.
 * - `j t^2 c s^2 (1 - s - 3 c / 2 + c s)` for a jump `j` of the acceleration. It is greatest at
 *   `s = (2 - 3 c) / (3 - 3 c)`, where it is `4 c (1 - 3 c / 2)^3 j t^2 / (27 (1 - c)^2)`, so at most
 *   `j t^2` times the value of this factor at `c = (5 − √13) / 6`.
 *
 * - A jump of jerk adds the positive part of `(s - c)^3` times `j t^3 / 6`. Subtracting its
 *   Hermite interpolant gives a stationary point at `1 - 2 (1 - c) / (3 - 2 c)` on the
 *   longer side. The maximum increases up to the central bend, where it is `j t^3 / 192`.
 *
 * @param length Seconds between both ends.
 * @param place Share of the time at which the bend lies. Absent, the one at which most is missed.
 */
export function straysAcross(
  { rate, acceleration, jerk = 0 }: Pick<IAutoMovieResolvedSpan.IBend, "rate" | "acceleration" | "jerk">,
  length: number,
  place?: number,
): boolean {
  const third = jerk * length * length * length;
  if (place === undefined)
    return (4 * rate * length) / 27 + MOST * acceleration * length * length + third / 192 > 1;
  const c: number = Math.min(place, 1 - place);
  const before: number = Math.max(0, 1 - 3 * c);
  const long = 1 - c;
  const share = c * long / (3 - 2 * c);
  const turned: number = before === 0
    ? 0
    : (4 * before * before * before) / (27 * (1 - 2 * c) * (1 - 2 * c));
  return (
    Math.max(2 * c * c * (1 - c) * (1 - c), turned) * rate * length +
      accelerationShare(c) * acceleration * length * length +
      (2 * share * share * long / 3) * third >
    1
  );
}
