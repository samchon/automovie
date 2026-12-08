import { SHARED_CLOCK } from "./SHARED_CLOCK";

/**
 * Placed event shares and grip shares use the same film clock tolerance.
 */
export function sameSharedSecond(a: number, b: number): boolean {
  return Math.abs(a - b) <= SHARED_CLOCK;
}
