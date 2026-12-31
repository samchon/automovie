import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";

/** The nearer end is at most half a span away, even at a corner of the error. */
export function speedRest(speed: number, span: number): number {
  if (speed === 0) return 0;
  if (!(speed > 0) || !Number.isFinite(speed)) return Infinity;
  return ((1 + BOUND_ROUNDING) * speed * span) / 2 + Number.MIN_VALUE;
}
