/*
 * The squared distance between two boxes given by their least and greatest
 * corners.
 */
export function boxGap2(
  low: readonly number[],
  high: readonly number[],
  otherLow: readonly number[],
  otherHigh: readonly number[],
): number {
  let total: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    const apart: number = Math.max(
      0,
      low[axis]! - otherHigh[axis]!,
      otherLow[axis]! - high[axis]!,
    );
    total += apart * apart;
  }
  return total;
}
