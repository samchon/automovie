/** Maximum projection after turning either way by at most half a facet. */
export function halfFacetSupport(
  x: number,
  z: number,
  u: number,
  v: number,
  cos: number,
  sin: number,
): number {
  // As in pbrt-v4 20e41fd83789 AnimatedTransform::BoundPointMotion
  // (Apache-2.0), include interior extrema. The planar projection
  // a cos(t) + b sin(t) peaks at atan2(b, a) or at an endpoint.
  const a: number = u * x + v * z;
  const b: number = Math.abs(u * z - v * x);
  return b * cos <= a * sin ? Math.hypot(a, b) : a * cos + b * sin;
}
