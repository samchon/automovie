/*
 * A residual's squared length.
 */
export function squared(r: readonly number[]): number {
  let sum: number = 0;
  for (let i: number = 0; i < r.length; ++i) {
    const v: number = r[i]!;
    sum += v * v;
  }
  return sum;
}
