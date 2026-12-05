/**
 * Measure twice a planar triangle's signed area, in plain binary64.
 *
 * Positive when `a`, `b`, `c` turn counter-clockwise, zero when collinear to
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
