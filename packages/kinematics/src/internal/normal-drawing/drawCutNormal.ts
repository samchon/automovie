import { AutoMovieGeometryMath as GeometryMath } from "@automovie/geometry";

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
  if (least >= most)
    return Number.isFinite(least)
      ? least
      : Number.isFinite(most)
        ? most
        : 0;
  const low: number = least === -Infinity
    ? 0
    : least === Infinity
      ? 1
      : upperTail(-least);
  const high: number = upperTail(most);
  const span: number = least >= 0
    ? upperTail(least) - high
    : most <= 0
      ? upperTail(-most) - low
      : 1 - low - high;
  if (!(span > 0))
    return Math.abs(least) <= Math.abs(most) ? least : most;
  const below: number = low + (draw + HALF_STEP) * span;
  const above: number = high + (1 - draw - HALF_STEP) * span;
  const value: number = below <= above
    ? -invertTail(below)
    : invertTail(above);
  return Math.min(most, Math.max(least, value));
}

/** Half the step between two neighbours among the even draws from 0 to 1, two to the power of -54. */
const HALF_STEP: number = 5.551115123125783e-17;

/** Height of the bell curve in its middle, `1 / √(2π)`. */
const HEIGHT: number = 0.3989422804014327;

/** From here on the continued fraction is the more exact of both forms of the tail. */
const FAR: number = 3;

/** Terms of the continued fraction. */
const TERMS: number = 64;

/** The share of the standard normal law above `x`, `1 - Φ(x)`. */
function upperTail(x: number): number {
  if (x === Infinity) return 0;
  if (x === -Infinity) return 1;
  const abs: number = Math.abs(x);
  const share: number = shareBehind(
    abs,
    HEIGHT * GeometryMath.exp((-abs * abs) / 2),
  );
  return x >= 0 ? share : 1 - share;
}

/** Non-negative place behind which the bell curve has the share `tail` (at most 0.5). */
function invertTail(tail: number): number {
  let place: number = 0;
  for (;;) {
    const height: number = HEIGHT * GeometryMath.exp((-place * place) / 2);
    const next: number = place + (shareBehind(place, height) - tail) / height;
    if (!(next > place)) break;
    place = next;
  }
  return place;
}

/** The share of the bell curve behind a non-negative place on the upper side, from its height there. */
function shareBehind(place: number, height: number): number {
  if (place >= FAR) {
    let rest: number = place;
    for (let term: number = TERMS; term > 0; --term) rest = place + term / rest;
    return height / rest;
  }
  let sum: number = 0;
  let part: number = place;
  for (let odd: number = 3; sum + part !== sum; odd += 2) {
    sum += part;
    part *= (place * place) / odd;
  }
  return 0.5 - height * sum;
}
