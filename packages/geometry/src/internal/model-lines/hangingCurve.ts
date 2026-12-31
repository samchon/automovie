import { expBinary64, logBinary64 } from "../binary64/binary64Operations";

/**
 * Solve `sinh(x) / x = ratio`, of which half the opening of a hanging line follows.
 *
 * The function is convex and rises, so Newton's steps fall to the root once they stand
 * above it. The first start, from the series `1 + x² / 6`, does. The other one, from
 * `x = ln(2 ratio x)` taken twice, lies just below, and the first step passes the root.
 *
 * @param ratio The line's length over the distance, at least 1.
 */
export function hangingCurve(
  ratio: number,
  tolerance: number = Number.EPSILON,
): number {
  if (ratio <= 1) return 0;
  // The series misses the root here by a smaller share than rounding takes off the quotient.
  if (ratio - 1 < Math.sqrt(Number.EPSILON)) return Math.sqrt(6 * (ratio - 1));
  const stop: number = Math.max(Number.EPSILON, tolerance);
  const log: number = logBinary64(2 * ratio);
  let x: number = ratio < 3
    ? Math.sqrt(6 * (ratio - 1))
    : log + logBinary64(log);
  for (let step: number = 0; step < STEPS; ++step) {
    const pos: number = expBinary64(x);
    const neg: number = 1 / pos;
    const sinh: number = Math.abs(x) < 1e-4
      ? x * (1 + (x * x) / 6 * (1 + (x * x) / 20))
      : (pos - neg) / 2;
    const cosh: number = (pos + neg) / 2;
    const now: number = sinh / x;
    const change: number = (now - ratio) * x / (cosh - now);
    // The last step costs no reading and leaves only the square of what it changes.
    x -= change;
    if (Math.abs(change) <= stop * x) break;
  }
  return x;
}

/** More steps than any ratio takes. Rounding can move the last ones to and fro. */
const STEPS: number = 32;
