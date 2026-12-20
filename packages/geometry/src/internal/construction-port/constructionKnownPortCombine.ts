import type { ConstructionKnownPortVector } from "./ConstructionKnownPortVector";

/*
 * Convex point blend uses the actual fields, without extrapolated boundary
 * jets.
 */
export function constructionKnownPortCombine(
  a: ConstructionKnownPortVector,
  b: ConstructionKnownPortVector,
  h: number,
): ConstructionKnownPortVector {
  return [0, 1, 2].map(
    (k: number): number => (1 - h) * a[k]! + h * b[k]!,
  ) as ConstructionKnownPortVector;
}
