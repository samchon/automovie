/*
 * A residual's squared length.
 */
export function squared(r: readonly number[]): number {
  return r.reduce((sum: number, v: number): number => sum + v * v, 0);
}
