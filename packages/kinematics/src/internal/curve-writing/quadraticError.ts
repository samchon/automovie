import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";

/**
 * Bound an error from its largest norm at three equally spaced nodes and its third derivative.
 *
 * On -1, 0 and 1 the absolute interpolation weights sum to at most 5/4.
 * The product of the three distances peaks at 2/(3 sqrt(3)). Divide by
 * 3! and scale by the cubed node spacing for the remainder.
 */
export function quadraticError(miss: number, jerk: number, gap: number): number {
  const remainder = jerk * gap * gap * gap / (9 * Math.sqrt(3));
  return (1 + BOUND_ROUNDING) * (1.25 * miss + remainder) + Number.MIN_VALUE;
}
