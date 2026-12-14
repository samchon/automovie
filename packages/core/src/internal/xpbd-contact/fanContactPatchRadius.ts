/**
 * `F(s)`: the integral of the distance from the centroid over the triangle
 * between the centroid and the stretch of an edge's line up to `s`, the edge's
 * line at distance `p` and `s` measured along it from the foot of that
 * distance.
 */
export function fanContactPatchRadius(p: number, s: number): number {
  return (p / 6) * (s * Math.hypot(p, s) + p * p * Math.asinh(s / p));
}
