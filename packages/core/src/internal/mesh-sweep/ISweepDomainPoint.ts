/**
 * A point of a sweep's `u` (spine) by `v` (loop) domain: a surface
 * construction's domain point, a feature's nearest point or a bilinear
 * inversion's local coordinates.
 */
export interface ISweepDomainPoint {
  u: number;
  v: number;
}
