/**
 * Whether a point is exactly one of the triangle's corners. The barycentric
 * coordinates of a shared corner come out as a rounding residue rather than an
 * exact zero, so two triangles of one surface sharing a vertex could report
 * each other; the shared corner is excluded by identity before the arithmetic.
 */
export function touchesTriangleCorner(
  point: number[],
  triangle: number[][],
): boolean {
  for (const corner of triangle)
    if (
      point[0] === corner[0] &&
      point[1] === corner[1] &&
      point[2] === corner[2]
    )
      return true;
  return false;
}
