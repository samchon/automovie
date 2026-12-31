import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Prepare a standard normal draw cut to `[least, most]`.
 *
 * Computes the tail probabilities and cumulative span once for the interval,
 * then maps each even draw `u` in `[0, 1)` linearly onto `[Φ(least), Φ(most)]`
 * and inverts `Φ` by Newton's method from the middle.
 *
 * @param least Lower bound in standard deviations, `-Infinity` for none.
 * @param most Upper bound in standard deviations, `Infinity` for none.
 * @reference George Marsaglia, Evaluating the Normal Distribution, Journal of Statistical
 *   Software 11 (4), 2004, doi:10.18637/jss.v011.i04: the series about the middle.
 * @reference Abramowitz and Stegun, Handbook of Mathematical Functions, 26.2.11 and 26.2.14:
 *   the same series, and the continued fraction of the tail.
 */
export function prepareCutNormal(
  least: number = -Infinity,
  most: number = Infinity,
): (draw: number) => number {
  if (least >= most) {
    const fixed: number = least === -Infinity || most === Infinity
      ? 0
      : least === Infinity
        ? most === -Infinity
          ? 0
          : most
        : least;
    return (): number => fixed;
  }
  let low: number;
  let high: number;
  let span: number;
  if (least >= 0) {
    const upperLeast: number = upperTail(least);
    low = least === 0 ? upperLeast : 1 - upperLeast;
    high = upperTail(most);
    span = upperLeast - high;
  } else if (most <= 0) {
    low = upperTail(-least);
    const upperNegMost: number = upperTail(-most);
    high = most === 0 ? upperNegMost : 1 - upperNegMost;
    span = upperNegMost - low;
  } else {
    low = upperTail(-least);
    high = most === -least ? low : upperTail(most);
    span = 1 - low - high;
  }
  if (span <= 0) {
    const clamped: number = Math.abs(least) <= Math.abs(most) ? least : most;
    return (): number => clamped;
  }
  return (draw: number): number => {
    const below: number = low + (draw + HALF_STEP) * span;
    const above: number = high + (1 - draw - HALF_STEP) * span;
    const value: number = below <= above ? -invertTail(below) : invertTail(above);
    return Math.min(most, Math.max(least, value));
  };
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
    HEIGHT * AutoMovieGeometryMath.exp((-abs * abs) / 2),
  );
  return x >= 0 ? share : 1 - share;
}

/**
 * Non-negative place behind which the bell curve has the share `tail` (at most 0.5).
 *
 * Uses Peter Acklam's minimax rational approximation (`|err| < 1.15e-9`) followed by
 * one Halley refinement step (`O(|err|^3) < 1e-16`), avoiding repeated `exp` and series
 * iterations from `place = 0`.
 *
 * @reference Peter J. Acklam, An algorithm for computing the inverse normal cumulative
 *   distribution function, 2003.
 */
function invertTail(tail: number): number {
  if (tail >= 0.5) return 0;
  if (tail <= 0) return Infinity;
  let place: number;
  if (tail >= ACKLAM_LOW) {
    const q: number = 0.5 - tail;
    const r: number = q * q;
    place =
      ((((((A1 * r + A2) * r + A3) * r + A4) * r + A5) * r + A6) * q) /
      (((((B1 * r + B2) * r + B3) * r + B4) * r + B5) * r + 1);
  } else {
    const q: number = Math.sqrt(-2 * AutoMovieGeometryMath.log(tail));
    place =
      -(((((C1 * q + C2) * q + C3) * q + C4) * q + C5) * q + C6) /
      ((((D1 * q + D2) * q + D3) * q + D4) * q + 1);
  }
  const height: number = HEIGHT * AutoMovieGeometryMath.exp((-place * place) / 2);
  if (height > 0) {
    const delta: number = (shareBehind(place, height) - tail) / height;
    const denom: number = 1 - 0.5 * place * delta;
    const refined: number = denom > 0 ? place + delta / denom : place + delta;
    if (refined >= 0) place = refined;
  }
  return place;
}

/** Breakpoint separating Acklam's central rational polynomial from the asymptotic tail form. */
const ACKLAM_LOW: number = 0.02425;

// Acklam (2003) central rational approximation coefficients (max relative error < 1.15e-9).
const A1: number = -3.969683028665376e1;
const A2: number = 2.209460984245205e2;
const A3: number = -2.759285104469687e2;
const A4: number = 1.38357751867269e2;
const A5: number = -3.066479806614716e1;
const A6: number = 2.506628277459239;
const B1: number = -5.447609879822406e1;
const B2: number = 1.615858368580409e2;
const B3: number = -1.556989798598866e2;
const B4: number = 6.680131188771972e1;
const B5: number = -1.328068155288572e1;

// Acklam (2003) upper-tail rational approximation coefficients (max relative error < 1.15e-9).
const C1: number = -7.784894002430293e-3;
const C2: number = -3.223964580411365e-1;
const C3: number = -2.400758277161838;
const C4: number = -2.549732539343734;
const C5: number = 4.374664141464968;
const C6: number = 2.938163982698783;
const D1: number = 7.784695709041462e-3;
const D2: number = 3.224671290700398e-1;
const D3: number = 2.445134137142996;
const D4: number = 3.754408661907416;

/** The share of the bell curve behind a non-negative place on the upper side, from its height there. */
function shareBehind(place: number, height: number): number {
  if (place >= FAR) {
    const terms: number = Math.min(TERMS, Math.max(12, Math.ceil(120 / place)));
    let rest: number = place;
    for (let term: number = terms; term > 0; --term) rest = place + term / rest;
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
