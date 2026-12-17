import type { ConstructionKnownPortVector } from "./ConstructionKnownPortVector";

/*
 * Product-rule differences carry the weight derivatives in physical world
 * units.
 */
export function constructionKnownPortDifference(
  a: ConstructionKnownPortVector,
  b: ConstructionKnownPortVector,
  factor: number,
): ConstructionKnownPortVector {
  return [0, 1, 2].map(
    (k: number): number => factor * (b[k]! - a[k]!),
  ) as ConstructionKnownPortVector;
}
