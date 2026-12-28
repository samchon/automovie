import { measureTrianglePairGap } from "./measureTrianglePairGap";

/**
 * Squared distance between two triangles that do not cross: the least over
 * their nine edge pairs and each corner against the other triangle.
 */
export function triangleDistance2(
  a: Float64Array,
  b: Float64Array,
  scratch?: Float64Array,
): number {
  return measureTrianglePairGap(a, b, scratch ?? new Float64Array(3));
}
