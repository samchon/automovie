/**
 * Solve `sinh(x) / x = ratio`, of which half the opening of a hanging line follows.
 *
 * The function is convex and rises, so Newton's steps fall to the root once they stand
 * above it. The first start, from the series `1 + x² / 6`, does. The other one, from
 * `x = ln(2 ratio x)` taken twice, lies just below, and the first step passes the root.
 *
 * @param ratio The line's length over the distance, at least 1.
 */
export function hangingCurve(ratio: number): number {
  if (!(ratio > 1)) return 0;
  // The series misses the root here by a smaller share than rounding takes off the quotient.
  if (ratio - 1 < Math.sqrt(Number.EPSILON)) return Math.sqrt(6 * (ratio - 1));
  const log: number = Math.log(2 * ratio);
  let x: number = ratio < 3 ? Math.sqrt(6 * (ratio - 1)) : log + Math.log(log);
  for (let step: number = 0; step < STEPS; ++step) {
    const now: number = Math.sinh(x) / x;
    const change: number = (now - ratio) * x / (Math.cosh(x) - now);
    if (!(Math.abs(change) > Number.EPSILON * x)) break;
    x -= change;
  }
  return x;
}

/** More steps than any ratio takes. Rounding can move the last ones to and fro. */
const STEPS: number = 32;
