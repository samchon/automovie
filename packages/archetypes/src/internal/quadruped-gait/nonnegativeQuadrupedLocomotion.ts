import { refuseQuadrupedLocomotion } from "./refuseQuadrupedLocomotion";

/**
 * A nonnegative range, spread or hysteresis.
 */
export function nonnegativeQuadrupedLocomotion(value: number, axis: string): void {
  if (value < 0) refuseQuadrupedLocomotion(axis, value, "supply a nonnegative value");
}
