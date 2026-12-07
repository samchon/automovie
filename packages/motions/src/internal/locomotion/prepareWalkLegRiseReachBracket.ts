import { WALK_LEG_RISE_REACHED } from "./WALK_LEG_RISE_REACHED";

/**
 * Lower endpoint of the original reach bracket for a non-circular or unverified
 * input.
 */
export function prepareWalkLegRiseReachBracket(
  low: number,
  high: number,
  unreachable: (pitch: number) => boolean,
): number {
  while (high - low > WALK_LEG_RISE_REACHED) {
    const middle: number = (high + low) / 2;
    if (unreachable(middle)) high = middle;
    else low = middle;
  }
  return low;
}
