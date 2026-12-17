import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import { loadedQuadrupedRootRange } from "./loadedQuadrupedRootRange";

/**
 * A limb's cap on the root height, relaxed by its unloaded share of the leg's
 * reach: exact while the hoof bears, none in effect mid-swing, continuous
 * between.
 */
export function slackQuadrupedRootRange(
  high: number,
  constraint: IQuadrupedRootRangeConstraint,
): number {
  const free: number = 1 - loadedQuadrupedRootRange(constraint);
  return free === 0 || high === -Infinity
    ? high
    : high + free * constraint.reach.maximum;
}
