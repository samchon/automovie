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
  const width: number = h0 + h1;
  const d: number = ((2 * h0 + h1) * m0 - h0 * m1) / width;
  if (Math.sign(d) !== Math.sign(m0)) return 0;
  return Math.sign(m0) !== Math.sign(m1) && Math.abs(d) > 3 * Math.abs(m0)
    ? 3 * m0
    : d;
}
