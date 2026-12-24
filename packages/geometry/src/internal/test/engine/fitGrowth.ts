/**
 * The exponent `p` of the law `cost = c * size ** p` that fits best.
 *
 * Linear work gives one, quadratic work two. A cost with parts of lower order
 * gives less than its leading exponent.
 *
 * @param runs The size and the positive cost of each run, over at least three
 * sizes.
 */
export function fitGrowth(runs: readonly (readonly [size: number, cost: number])[]): number {
  const x: number[] = runs.map(([size]): number => Math.log(size));
  const y: number[] = runs.map(([, cost]): number => Math.log(cost));
  const mean = (list: readonly number[]): number => list.reduce((sum, v) => sum + v, 0) / list.length;
  const [mx, my] = [mean(x), mean(y)];
  let covariance: number = 0;
  let variance: number = 0;
  for (let i: number = 0; i < runs.length; ++i) {
    covariance += (x[i]! - mx) * (y[i]! - my);
    variance += (x[i]! - mx) ** 2;
  }
  return covariance / variance;
}
