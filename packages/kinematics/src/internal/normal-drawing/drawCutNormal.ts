import { prepareCutNormal } from "./prepareCutNormal";

/**
 * Draw from the standard normal law (mean 0, deviation 1) cut to `[least, most]`.
 *
 * Maps an even draw `u` in `[0, 1)` linearly onto the cumulative normal share
 * `[Φ(least), Φ(most)]` and inverts `Φ` by Newton's method from the middle.
 * The tails are cut off rather than laid onto the bounds, in O(1) without trial
 * draws, using only `AutoMovieGeometryMath.exp` for equal bits on every machine.
 *
 * @param draw Even draw in `[0, 1)`.
 * @param least Lower bound in standard deviations, `-Infinity` for none.
 * @param most Upper bound in standard deviations, `Infinity` for none.
 * @reference George Marsaglia, Evaluating the Normal Distribution, Journal of Statistical
 *   Software 11 (4), 2004, doi:10.18637/jss.v011.i04: the series about the middle.
 * @reference Abramowitz and Stegun, Handbook of Mathematical Functions, 26.2.11 and 26.2.14:
 *   the same series, and the continued fraction of the tail.
 */
export function drawCutNormal(
  draw: number,
  least: number = -Infinity,
  most: number = Infinity,
): number {
  return prepareCutNormal(least, most)(draw);
}
