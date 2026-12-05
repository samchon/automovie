import { refuseQuadrupedLocomotion } from "./refuseQuadrupedLocomotion";

/**
   * A positive SI time, speed or reference length.
   */
export function positiveQuadrupedLocomotion(value: number, axis: string): void {
  if (value <= 0) refuseQuadrupedLocomotion(axis, value, "supply a positive value");
}
