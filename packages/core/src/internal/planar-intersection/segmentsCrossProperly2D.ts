import { orient2d } from "../convex-hull/hullQueries/orient2d";

/**
 * Whether two flattened segments cross at a point interior to both.
 */
export function segmentsCrossProperly2D(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[],
): boolean {
  return (
    orient2d(a, b, c) * orient2d(a, b, d) < 0 &&
    orient2d(c, d, a) * orient2d(c, d, b) < 0
  );
}
