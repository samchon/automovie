import type { ConstructionBoundaryVector } from "./ConstructionBoundaryVector";

/*
 * Normal components distinguish transverse motion from an in-plane tangent.
 */
export function constructionBoundaryDot(
  a: ConstructionBoundaryVector,
  b: ConstructionBoundaryVector,
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
