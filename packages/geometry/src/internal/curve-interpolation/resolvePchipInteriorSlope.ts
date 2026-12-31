import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";

/**
 * Resolve the Fritsch–Butland slope between two adjacent intervals.
 *
 * Equal secants keep their value. A zero secant or a change of sign gives a
 * zero slope. Otherwise the slope is the weighted harmonic mean of the secants.
 *
 * @param h0 Width of the interval before the station.
 * @param h1 Width of the interval after the station.
 * @param m0 Secant of the interval before the station.
 * @param m1 Secant of the interval after the station.
 * @returns The monotone interior slope.
 * @reference Fritsch & Butland (1984), "A Method for Constructing Local
 *   Monotone Piecewise Cubic Interpolants", SIAM J. Sci. Stat. Comput.
 *   5(2):300-304
 */
export function resolvePchipInteriorSlope(
  h0: number,
  h1: number,
  m0: number,
  m1: number,
): number {
  if (m0 === m1) return m0;
  if (m0 === 0 || m1 === 0 || Math.sign(m0) !== Math.sign(m1)) return 0;
  // The sum of both weights is at most six times the larger width.
  // Their common scale cancels in the harmonic mean.
  const largest: number = Math.max(h1, h0);
  if (largest > Number.MAX_VALUE / 6 || largest < MINIMUM_NORMAL_BINARY64) {
    h0 /= largest;
    h1 /= largest;
  }
  const w1: number = 2 * h1 + h0;
  const w2: number = h1 + 2 * h0;
  const denominator: number = w1 / m0 + w2 / m1;
  const magnitude: number = Math.abs(denominator);
  if (magnitude !== Infinity && magnitude >= MINIMUM_NORMAL_BINARY64)
    return (w1 + w2) / denominator;
  // Very small secants can overflow the reciprocal sum. Divide by the smaller
  // magnitude first to bound both secant ratios by one.
  const least: number = Math.min(Math.abs(m0), Math.abs(m1));
  const weight: number = Math.max(w1, w2);
  const x: number = w1 / weight;
  const y: number = w2 / weight;
  return least * ((x + y) / (x * (least / m0) + y * (least / m1)));
}
