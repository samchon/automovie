import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";

/**
 * Resolve a PCHIP endpoint slope from the nearest two intervals.
 *
 * The one-sided three-point slope is zeroed when it opposes the first secant,
 * and clipped to three times that secant when the secants change sign.
 *
 * @param h0 Width of the interval at the endpoint.
 * @param h1 Width of the neighbouring interval.
 * @param m0 Secant of the interval at the endpoint.
 * @param m1 Secant of the neighbouring interval.
 * @returns The monotone endpoint slope.
 */
export function resolvePchipEndSlope(
  h0: number,
  h1: number,
  m0: number,
  m1: number,
): number {
  if (m0 === m1) return m0;
  // Endpoint weights sum to at most four widths in magnitude. Their
  // common factor cancels, including when the unscaled sum would overflow.
  const largest = Math.max(h0, h1);
  if (largest > Number.MAX_VALUE / 4 || largest < MINIMUM_NORMAL_BINARY64) {
    h0 /= largest;
    h1 /= largest;
  }
  const width = h0 + h1;
  const weight = 2 * h0 + h1;
  let d: number;
  const magnitude = Math.max(Math.abs(m0), Math.abs(m1));
  if (magnitude === 0) return 0;
  if (
    magnitude > Number.MAX_VALUE / 4 / Math.max(h0, h1) ||
    magnitude < MINIMUM_NORMAL_BINARY64 / Math.max(h0, h1)
  ) {
    // Keep products bounded before subtracting two large, like-signed terms.
    d = ((weight / width) * (m0 / magnitude) - (h0 / width) * (m1 / magnitude)) * magnitude;
  } else d = (weight * m0 - h0 * m1) / width;
  if (Math.sign(d) !== Math.sign(m0)) return 0;
  return Math.sign(m0) !== Math.sign(m1) && Math.abs(d) > 3 * Math.abs(m0)
    ? 3 * m0
    : d;
}
