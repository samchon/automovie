import type { IBodyShare } from "./IBodyShare";

/**
 * Sum the controls that a time takes into the change and its rate.
 *
 * @param controls The values of each control, the variables of every actor in order.
 */
export function gatherBodyShares(shares: readonly IBodyShare[], controls: readonly Float64Array[],
  change: Float64Array, moving: Float64Array): void {
  change.fill(0);
  moving.fill(0);
  for (const { control, value, rate } of shares) for (const [i, own] of controls[control]!.entries()) {
    change[i]! += value * own;
    moving[i]! += rate * own;
  }
}
