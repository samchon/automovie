/**
 * One triangle's centroid coordinate on one axis. A mean of finite values stays
 * bounded by them even when their plain sum overflows, so an overflowing sum is
 * averaged after scaling by the largest magnitude.
 */
export function centroid(
  corner: Float64Array,
  t: number,
  axis: number,
): number {
  const a: number = corner[9 * t + axis]!;
  const b: number = corner[9 * t + 3 + axis]!;
  const c: number = corner[9 * t + 6 + axis]!;
  const scale: number = Math.max(Math.abs(a), Math.abs(b), Math.abs(c));
  // Coordinates past a third of the largest double can overflow their sum.
  if (scale <= Number.MAX_VALUE / 3) return (a + b + c) / 3;
  return ((a / scale + b / scale + c / scale) / 3) * scale;
}
