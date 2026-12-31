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
  const dx: number = Math.max(0, low[0]! - otherHigh[0]!, otherLow[0]! - high[0]!);
  const dy: number = Math.max(0, low[1]! - otherHigh[1]!, otherLow[1]! - high[1]!);
  const dz: number = Math.max(0, low[2]! - otherHigh[2]!, otherLow[2]! - high[2]!);
  return dx * dx + dy * dy + dz * dz;
}
