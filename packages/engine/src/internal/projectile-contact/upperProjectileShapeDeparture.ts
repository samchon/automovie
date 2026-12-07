import { adjacentFloat64 } from "../binary64/binary64Operations";

/**
 * Round upward, making an unrepresentable enclosure inconclusive.
 */
export function upperProjectileShapeDeparture(rounded: number): number {
  return rounded < Number.MAX_VALUE
    ? adjacentFloat64(rounded, true)
    : Infinity;
}
