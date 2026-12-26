import type { IAutoMovieResolvedSpan } from "@automovie/interface";

/**
 * Whether one cubic over a time that holds a bend can miss the curve by more than its tolerance.
 *
 * The cubic has the place and the rate of the curve at both ends. Let the time last `t` seconds, and
 * let the bend leave the share `c` of it behind itself, at most a half. The other half is its mirror.
 * What the bend adds to a smooth curve is then missed at the share `s` before it by:
 *
 * - `j t s^2 (c (3 - 2 s) - 1 + s)` for a jump `j` of the rate. It is greatest at the bend itself, where
 *   it is `2 c^2 (1 - c)^2 j t`, so at most `j t / 8` for `c = 1 / 2`.
 * - `j t^2 c s^2 (1 - s - 3 c / 2 + c s)` for a jump `j` of the acceleration. It is greatest at
 *   `s = (2 - 3 c) / (3 - 3 c)`, where it is `4 c (1 - 3 c / 2)^3 j t^2 / (27 (1 - c)^2)`, so at most
 *   `j t^2 / 62` for `c = 0.235`.
 *
 * @param length Seconds between both ends.
 * @param place Share of the time at which the bend lies. Absent, the one at which most is missed.
 */
export function straysAcross(
  { rate, acceleration }: Pick<IAutoMovieResolvedSpan.IBend, "rate" | "acceleration">,
  length: number,
  place?: number,
): boolean {
  if (place === undefined) return (rate * length) / 8 + (acceleration * length * length) / 62 > 1;
  const c: number = Math.min(place, 1 - place);
  const left: number = 1 - 1.5 * c;
  return (
    2 * c * c * (1 - c) * (1 - c) * rate * length +
      (4 * c * left * left * left * acceleration * length * length) / (27 * (1 - c) * (1 - c)) >
    1
  );
}
