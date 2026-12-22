/**
 * Draw positive shares about 1 with a stated standard deviation, whose sum is their count.
 *
 * The shares are log-normal: `exp(s z)` with `s^2 = ln(1 + d^2)` deviates by `d`
 * of its mean and never reaches 0. Dividing by the mean of the drawn ones keeps
 * the whole that they share.
 *
 * @param deviation The standard deviation, as a share.
 * @param draw A standard normal value for an index.
 * @param most The greatest share allowed, at least 1. Draws beyond it narrow all of them together.
 */
export function scatterShares(count: number, deviation: number, draw: (index: number) => number, most: number = Infinity): number[] {
  const spread: number = Math.sqrt(Math.log1p(deviation ** 2));
  const drawn: readonly number[] = Array.from({ length: count }, (_: unknown, k: number): number => Math.exp(spread * draw(k)));
  const mean: number = drawn.reduce((sum: number, one: number): number => sum + one, 0) / count;
  const greatest: number = Math.max(...drawn) / mean;
  const kept: number = greatest <= most ? 1 : (most - 1) / (greatest - 1);
  return drawn.map((one: number): number => 1 + kept * (one / mean - 1));
}
