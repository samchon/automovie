import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";

/**
 * Bound an error from its largest norm at three nodes and its third derivative.
 *
 * On the left gap only the last weight can be negative. Its magnitude is at most
 * left² / (4 right (left + right)). Reverse the roles for the right gap.
 * Lengthening the two gaps to the larger one can only increase the product of
 * distances at a fixed distance from the middle node. On -1, 0 and 1 its
 * maximum is 2/(3 sqrt(3)). Divide by 3! for the remainder.
 */
export function quadraticError(miss: number, jerk: number, left: number, right: number): number {
  const gap = Math.max(left, right);
  const short = Math.min(left, right);
  if (short <= 0) return Infinity;
  const weight = gap === short ? 1.25 : 1 + (gap / short) / (2 * (1 + short / gap));
  const remainder = jerk * gap * gap * gap / (9 * Math.sqrt(3));
  return (1 + BOUND_ROUNDING) * (weight * miss + remainder) + Number.MIN_VALUE;
}
