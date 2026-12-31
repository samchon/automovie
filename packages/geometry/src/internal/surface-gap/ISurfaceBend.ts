/**
 * How far the supporting place of a smooth piece moves in the plane of touch while its outward
 * normal turns, metres a radian.
 *
 * It is the inverse of the curvature: the radius for a ball, and 0 for a sharp corner. For a disc of
 * radius `R` whose axis stands at an angle of sine `s` from the normal it is `R / s` along its rim.
 */
export interface ISurfaceBend {
  readonly uu: number;
  readonly uv: number;
  readonly vv: number;
}
