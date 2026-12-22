import type { IBodyShare } from "./IBodyShare";

/**
 * Sum the controls that a time takes into the change of every actor and its rate.
 *
 * @param controls One control after the other, each with the variables of every actor in order.
 */
export function gatherBodyShares(shares: readonly IBodyShare[], controls: Float64Array,
  changes: readonly Float64Array[], rates: readonly Float64Array[]): void {
  let width: number = 0;
  for (const [a, values] of changes.entries()) {
    width += values.length;
    values.fill(0);
    rates[a]!.fill(0);
  }
  for (const { control, value, rate } of shares) {
    let at: number = control * width;
    for (const [a, values] of changes.entries()) {
      const moving: Float64Array = rates[a]!;
      for (let i: number = 0; i < values.length; ++i, ++at) {
        values[i]! += value * controls[at]!;
        moving[i]! += rate * controls[at]!;
      }
    }
  }
}
