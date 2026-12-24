/** Tell how fast a rate goes along a way, as a share of it per second. Beside a way of no length there is none. */
export function alongOf(
  rate: readonly number[],
  slope: readonly number[],
): number {
  const square: number = slope.reduce(
    (sum: number, one: number): number => sum + one * one,
    0,
  );
  return square === 0
    ? 0
    : rate.reduce((sum: number, one: number, c: number): number => sum + one * slope[c]!, 0) / square;
}
