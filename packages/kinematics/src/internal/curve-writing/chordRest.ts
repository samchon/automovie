import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";

/**
 * A curve with second derivative of norm at most A leaves its chord by
 * at most A t (h - t) / 2, greatest halfway along the span h. Apply this
 * to the difference of two curves as well as to a single curve.
 */
export function chordRest(acceleration: number, span: number): number {
  if (acceleration === 0) return 0;
  if (!(acceleration > 0) || !Number.isFinite(acceleration)) return Infinity;
  const rest: number = acceleration * span * span / 8;
  return (1 + BOUND_ROUNDING) * rest + Number.MIN_VALUE;
}
