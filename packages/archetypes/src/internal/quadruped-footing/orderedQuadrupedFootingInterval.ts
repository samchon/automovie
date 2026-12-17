import type { QuadrupedFootingInterval } from "./QuadrupedFootingInterval";

/**
 * Whether an authored half-open world interval runs from its lower bound up
 * to a greater upper bound.
 */
export function orderedQuadrupedFootingInterval(
  span: QuadrupedFootingInterval,
): boolean {
  return span[0] < span[1];
}
