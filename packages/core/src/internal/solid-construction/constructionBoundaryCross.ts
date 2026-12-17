import type { ConstructionBoundaryVector } from "./ConstructionBoundaryVector";

/*
 * Oriented plane normal and its derivative use the original unnormalized frame.
 */
export function constructionBoundaryCross(
  a: ConstructionBoundaryVector,
  b: ConstructionBoundaryVector,
): ConstructionBoundaryVector {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
