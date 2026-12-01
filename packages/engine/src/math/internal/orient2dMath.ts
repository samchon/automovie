/*
 * Twice the signed area of the triangle `a`, `b`, `c` in binary64.
 */
export function orient2dMath(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
): number {
  return (b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!);
}
