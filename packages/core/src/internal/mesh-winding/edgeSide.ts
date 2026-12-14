/*
 * The side of the point on the directed edge from corner `s` to corner `e`,
 * both seen from the point: ((e - s) x (p - s)) . n, which is (e - s) x (-s)
 * dotted with the normal, positive inside a counter-clockwise triangle. Subtract
 * the translated corners to preserve their binary64 rounding at the query point.
 */
export function edgeSide(
  sx: number,
  sy: number,
  sz: number,
  ex: number,
  ey: number,
  ez: number,
  nx: number,
  ny: number,
  nz: number,
): number {
  const dx: number = ex - sx;
  const dy: number = ey - sy;
  const dz: number = ez - sz;
  return (
    (dy * -sz - dz * -sy) * nx +
    (dz * -sx - dx * -sz) * ny +
    (dx * -sy - dy * -sx) * nz
  );
}
