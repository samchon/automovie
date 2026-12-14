/**
 * The least offset along an axis that brings every foot's place on it into the
 * range, or none where the stance sweeps farther than the range.
 */
export function prepareOffset(
  nominal: number,
  deviation: number,
): (min: number, max: number) => number {
  const least: number = nominal - deviation;
  const greatest: number = nominal + deviation;
  return (min: number, max: number): number => {
    const low: number = least - min;
    const high: number = greatest - max;
    return low > high ? 0 : Math.min(Math.max(0, low), high);
  };
}
