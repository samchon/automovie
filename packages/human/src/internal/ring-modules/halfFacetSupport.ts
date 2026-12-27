import { AutoMovieGeometryMath } from "@automovie/geometry";
/**
 * Maximum projection after turning either way by at most half a facet.
 *
 * @reference [pbrt-v4](https://github.com/mmp/pbrt-v4): the bounds of a moving point
 */
export function halfFacetSupport(
  x: number,
  z: number,
  u: number,
  v: number,
  cos: number,
  sin: number,
): number {
  // As pbrt bounds the motion of a point, include interior extrema. The planar projection a
  // cos(t) + b sin(t) peaks at atan2(b, a) or at an endpoint.
  const a: number = u * x + v * z;
  const b: number = Math.abs(u * z - v * x);
  return b * cos <= a * sin
    ? AutoMovieGeometryMath.hypot(a, b)
    : a * cos + b * sin;
}
