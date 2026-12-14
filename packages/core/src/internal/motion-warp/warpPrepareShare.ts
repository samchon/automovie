import { warpPrepareTurn } from "./warpPrepareTurn";

/**
 * Prepare the minimum-jerk translation weight over local seconds.
 */
export function warpPrepareShare(
  start: number,
  end: number,
): (t: number) => number {
  return warpPrepareTurn(start, end, 1);
}
