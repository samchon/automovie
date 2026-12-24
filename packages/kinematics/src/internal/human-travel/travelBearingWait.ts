import { FOOT_BEARING } from "../human-support/FOOT_BEARING";

/** Invert the cubic foot lift to find the fraction of swing before translation. */
export function travelBearingWait(lift: number): number {
  return lift > FOOT_BEARING
    ? 0.25 - Math.sin(Math.asin(1 - 2 * FOOT_BEARING / lift) / 3) / 2
    : 0;
}
