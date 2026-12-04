/**
 * Twice the signed area of a planar triangle, in ordinary binary64: positive
 * when `a`, `b`, `c` turn counterclockwise, zero when they are collinear to
 * rounding.
 *
 * @param a The first point, `[x, y]`.
 * @param b The second point, `[x, y]`.
 * @param c The third point, `[x, y]`.
 * @returns `(b - a) x (c - a)`.
 */
export function orient2d(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
): number {
  return (
    (b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!)
  );
}
