import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Tell how many seconds more a movement needs to keep the greatest value of one of its rates.
 *
 * A movement that lasts `s` times as long has this rate divided by a power of `s`, so the least
 * `s` is a root of what the rate has over its limit. The limit counts as kept while the answer is
 * no more than the tolerance of time: nobody sees the difference, so it moves no second and is no
 * finding.
 *
 * @param rate Greatest size of the rate now, in the unit of its limit.
 * @param limit Greatest size that is allowed, above 0.
 * @param power How fast the rate falls with the time: 1 for a speed, 2 for an acceleration, 3 for
 *   how fast a lean changes that balances the turning.
 * @param seconds How long the movement lasts now.
 * @returns 0 for a rate within its limit.
 */
export function missingTime(
  rate: number,
  limit: number,
  power: 1 | 2 | 3,
  seconds: number,
): number {
  if (rate <= limit) return 0;
  const over: number = rate / limit;
  return ((power === 1 ? over : AutoMovieGeometryMath.pow(over, 1 / power)) -
    1) *
    seconds;
}
