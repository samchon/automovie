/**
 * Distance within which two points of a figure reaching `reach` from its
 * origin are one point.
 *
 * Coordinates that describe one place through different calculations part by
 * their rounding, which grows with their size. The share of 1e-12 is the
 * relative precision Manifold keeps for double coordinates
 * (`kMinRelativePrecision`, include/manifold/common.h:116, and
 * src/properties.cpp:445, at 84d02588; Apache-2.0).
 *
 * @reference [Manifold](https://github.com/elalish/manifold): the relative precision of
 * double coordinates
 */
export function weldDistance(reach: number): number {
  return 1e-12 * reach;
}
