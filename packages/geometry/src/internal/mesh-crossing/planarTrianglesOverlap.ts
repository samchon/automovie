/**
 * Whether the interiors of two flattened triangles meet (scalar zero-allocation path).
 */
export function planarTrianglesOverlapScalars(
  a0x: number,
  a0y: number,
  a1x: number,
  a1y: number,
  a2x: number,
  a2y: number,
  b0x: number,
  b0y: number,
  b1x: number,
  b1y: number,
  b2x: number,
  b2y: number,
): boolean {
  const reach: number = Math.max(
    Math.abs(a0x),
    Math.abs(a0y),
    Math.abs(a1x),
    Math.abs(a1y),
    Math.abs(a2x),
    Math.abs(a2y),
    Math.abs(b0x),
    Math.abs(b0y),
    Math.abs(b1x),
    Math.abs(b1y),
    Math.abs(b2x),
    Math.abs(b2y),
  );
  // A step is the spacing of the largest coordinate. Each coordinate is off by
  // half a step, so a difference is off by two steps with its own rounding, and
  // each product adds one. A side multiplies differences of the edge with
  // differences of the arm to the point, so it is off by at most four steps per
  // unit of either.
  const slack: number = 4 * Number.EPSILON * reach;

  function side(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    px: number,
    py: number,
  ): number {
    const edgeX: number = bx - ax;
    const edgeY: number = by - ay;
    const armX: number = px - ax;
    const armY: number = py - ay;
    const area: number = edgeX * armY - edgeY * armX;
    const rounding: number =
      slack *
      (Math.abs(edgeX) + Math.abs(edgeY) + Math.abs(armX) + Math.abs(armY));
    return Math.abs(area) <= rounding ? 0 : area > 0 ? 1 : -1;
  }

  function separates(
    t0x: number,
    t0y: number,
    t1x: number,
    t1y: number,
    t2x: number,
    t2y: number,
    o0x: number,
    o0y: number,
    o1x: number,
    o1y: number,
    o2x: number,
    o2y: number,
  ): boolean {
    const turn: number = side(t0x, t0y, t1x, t1y, t2x, t2y);
    if (turn === 0) return true;
    if (
      turn * side(t0x, t0y, t1x, t1y, o0x, o0y) <= 0 &&
      turn * side(t0x, t0y, t1x, t1y, o1x, o1y) <= 0 &&
      turn * side(t0x, t0y, t1x, t1y, o2x, o2y) <= 0
    ) {
      return true;
    }
    if (
      turn * side(t1x, t1y, t2x, t2y, o0x, o0y) <= 0 &&
      turn * side(t1x, t1y, t2x, t2y, o1x, o1y) <= 0 &&
      turn * side(t1x, t1y, t2x, t2y, o2x, o2y) <= 0
    ) {
      return true;
    }
    return (
      turn * side(t2x, t2y, t0x, t0y, o0x, o0y) <= 0 &&
      turn * side(t2x, t2y, t0x, t0y, o1x, o1y) <= 0 &&
      turn * side(t2x, t2y, t0x, t0y, o2x, o2y) <= 0
    );
  }

  return (
    !separates(a0x, a0y, a1x, a1y, a2x, a2y, b0x, b0y, b1x, b1y, b2x, b2y) &&
    !separates(b0x, b0y, b1x, b1y, b2x, b2y, a0x, a0y, a1x, a1y, a2x, a2y)
  );
}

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
  const a0: readonly number[] = first[0]!;
  const a1: readonly number[] = first[1]!;
  const a2: readonly number[] = first[2]!;
  const b0: readonly number[] = second[0]!;
  const b1: readonly number[] = second[1]!;
  const b2: readonly number[] = second[2]!;
  return planarTrianglesOverlapScalars(
    a0[0]!,
    a0[1]!,
    a1[0]!,
    a1[1]!,
    a2[0]!,
    a2[1]!,
    b0[0]!,
    b0[1]!,
    b1[0]!,
    b1[1]!,
    b2[0]!,
    b2[1]!,
  );
}
