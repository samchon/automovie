import { planarTrianglesOverlapScalars } from "./planarTrianglesOverlapScalars";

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
