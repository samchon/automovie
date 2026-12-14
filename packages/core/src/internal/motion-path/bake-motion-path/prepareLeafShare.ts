/**
 * A reader of a leaf's `u` at a distance past its start: the cubic Hermite
 * through its ends with their rates by distance.
 */
export function prepareLeafShare(
  low: number,
  high: number,
  lowRate: number,
  highRate: number,
  length: number,
): (distance: number) => number {
  const a: number = lowRate * length;
  const b: number = highRate * length;
  const rise: number = high - low;
  const second: number = 3 * rise - 2 * a - b;
  const third: number = a + b - 2 * rise;
  return (distance: number): number => {
    const u: number = distance / length;
    return low + u * (a + u * (second + u * third));
  };
}
