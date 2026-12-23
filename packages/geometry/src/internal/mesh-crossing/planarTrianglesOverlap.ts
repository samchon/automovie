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
  // Each coordinate is off by half a step and each difference by another, so a
  // side is off by at most four steps of the largest coordinate per unit of edge.
  const slack: number = 4 * Number.EPSILON * reach;
  function separates(
    triangle: readonly (readonly number[])[],
    other: readonly (readonly number[])[],
  ): boolean {
    const side = (
      a: readonly number[],
      b: readonly number[],
      point: readonly number[],
    ): number =>
      (b[0]! - a[0]!) * (point[1]! - a[1]!) -
      (b[1]! - a[1]!) * (point[0]! - a[0]!);
    const turn: number = Math.sign(
      side(triangle[0]!, triangle[1]!, triangle[2]!),
    );
    if (turn === 0) return true;
    return triangle.some((a, index) => {
      const b: readonly number[] = triangle[(index + 1) % 3]!;
      const touching: number =
        slack * (Math.abs(b[0]! - a[0]!) + Math.abs(b[1]! - a[1]!));
      return other.every((point) => turn * side(a, b, point) <= touching);
    });
  }
  return !separates(first, second) && !separates(second, first);
}
