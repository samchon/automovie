import { clampUnitInterval } from "../../scalar-arithmetic/scalarArithmetic/clampUnitInterval";

/**
 * Prepare quintic smootherstep with its input clamped to [0, 1].
 *
 * Both endpoint derivatives through second order are zero.
 * Uses the normalized minimum-jerk polynomial of Flash and Hogan (1985).
 */
export function prepareSmoother(): (ratio: number) => number {
  return (ratio: number): number => {
    const u: number = clampUnitInterval(ratio);
    return u * u * u * (u * (6 * u - 15) + 10);
  };
}
