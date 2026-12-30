import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { resolvePchipEndSlope } from "./resolvePchipEndSlope";

/**
 * Resolve Fritsch–Butland slopes from corresponding positive finite interval
 * widths and finite secants. The result has one more entry than the interval
 * arrays.
 *
 * @reference Fritsch & Butland (1984), "A Method for Constructing Local
 *   Monotone Piecewise Cubic Interpolants", SIAM J. Sci. Stat. Comput.
 *   5(2):300-304
 */
export function resolvePchipSlopes(
  h: readonly number[],
  m: readonly number[],
  output?: number[],
): number[] {
  const count = h.length;
  if (!count || count !== m.length)
    throw new Error("Positive widths and matching secants required");
  let previous = h[0]!;
  if (previous <= 0) throw new Error("Positive widths and matching secants required");
  let left = m[0]!;
  const d: number[] = output ?? new Array<number>(count + 1);
  if (count === 1) {
    d[0] = left;
    d[1] = left;
    return d;
  }
  for (let i = 1; i < count; ++i) {
    const width = h[i]!;
    if (width <= 0) throw new Error("Positive widths and matching secants required");
    const right = m[i]!;
    if (i === 1) d[0] = resolvePchipEndSlope(previous, width, left, right);
    if (left === right) d[i] = left;
    else if (left === 0 || right === 0 || Math.sign(left) !== Math.sign(right))
      d[i] = 0;
    else {
      // The sum of both weights is at most six times the larger width.
      // Their common scale cancels in the harmonic mean.
      const largest = Math.max(width, previous);
      let a = previous;
      let b = width;
      if (largest > Number.MAX_VALUE / 6 || largest < MINIMUM_NORMAL_BINARY64) {
        a /= largest;
        b /= largest;
      }
      const w1 = 2 * b + a;
      const w2 = b + 2 * a;
      const denominator = w1 / left + w2 / right;
      // Very small secants can overflow the reciprocal sum. Divide by
      // the smaller magnitude first to bound both secant ratios by one.
      if (Math.abs(denominator) === Infinity || Math.abs(denominator) < MINIMUM_NORMAL_BINARY64) {
        const least = Math.min(Math.abs(left), Math.abs(right));
        const weight = Math.max(w1, w2);
        const x = w1 / weight;
        const y = w2 / weight;
        d[i] = least * ((x + y) / (x * (least / left) + y * (least / right)));
      } else d[i] = (w1 + w2) / denominator;
    }
    if (i === count - 1) d[count] = resolvePchipEndSlope(width, previous, right, left);
    previous = width;
    left = right;
  }
  return d;
}
