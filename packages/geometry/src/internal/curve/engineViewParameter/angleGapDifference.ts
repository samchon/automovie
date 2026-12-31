/** Recover (station - bottom) - (top - station) near an angle midpoint. */
export function angleGapDifference(
  station: number,
  bottom: number,
  top: number,
  lower: number,
  upper: number,
): number {
  const difference: number = lower - upper;
  if (Math.abs(difference) >= Math.max(lower, upper) / 2) return difference;
  // Within a factor of two the gap subtraction is exact. Restore the two
  // FastTwoSum remainders, which can contain the entire midpoint displacement.
  const lowTail: number = Math.abs(station) >= Math.abs(bottom)
    ? (station - lower) - bottom
    : (-bottom - lower) + station;
  const highTail: number = Math.abs(top) >= Math.abs(station)
    ? (top - upper) - station
    : (-station - upper) + top;
  return difference + (lowTail - highTail);
}
