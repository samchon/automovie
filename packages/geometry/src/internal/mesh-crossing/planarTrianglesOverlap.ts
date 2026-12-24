/**
 * Whether the interiors of two flattened triangles meet.
 *
 * Two convex shapes in one plane are apart exactly when an edge of one of them
 * has the whole other shape on its outer side. Triangles that share an edge or
 * a corner are apart, and a copy lies on its original. A depth that rounding of
 * the coordinates can produce counts as touching. A triangle without area
 * overlaps nothing.
 */
export function planarTrianglesOverlap(
  first: readonly (readonly number[])[],
  second: readonly (readonly number[])[],
): boolean {
  let reach: number = 0;
  for (const triangle of [first, second])
    for (const [x, y] of triangle)
      reach = Math.max(reach, Math.abs(x!), Math.abs(y!));
  // A step is the spacing of the largest coordinate. Each coordinate is off by
  // half a step, so a difference is off by two steps with its own rounding, and
  // each product adds one. A side multiplies differences of the edge with
  // differences of the arm to the point, so it is off by at most four steps per
  // unit of either.
  const slack: number = 4 * Number.EPSILON * reach;
  /** On which side of the edge the point lies, or zero within rounding. */
  function side(
    a: readonly number[],
    b: readonly number[],
    point: readonly number[],
  ): number {
    const edgeX: number = b[0]! - a[0]!;
    const edgeY: number = b[1]! - a[1]!;
    const armX: number = point[0]! - a[0]!;
    const armY: number = point[1]! - a[1]!;
    const area: number = edgeX * armY - edgeY * armX;
    const rounding: number =
      slack *
      (Math.abs(edgeX) + Math.abs(edgeY) + Math.abs(armX) + Math.abs(armY));
    return Math.abs(area) <= rounding ? 0 : Math.sign(area);
  }
  function separates(
    triangle: readonly (readonly number[])[],
    other: readonly (readonly number[])[],
  ): boolean {
    const turn: number = side(triangle[0]!, triangle[1]!, triangle[2]!);
    if (turn === 0) return true;
    return triangle.some((a, index) => {
      const b: readonly number[] = triangle[(index + 1) % 3]!;
      return other.every((point) => turn * side(a, b, point) <= 0);
    });
  }
  return !separates(first, second) && !separates(second, first);
}
