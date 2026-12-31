import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";

/**
 * Greatest error between two seconds of a cubic that has the value and the rate of the movement at both.
 *
 * @param fourth Greatest fourth rate of the movement between them.
 */
export function cubicRest(fourth: number, span: number): number {
  return ((1 + BOUND_ROUNDING) * fourth * span * span * span * span) / 384;
}
