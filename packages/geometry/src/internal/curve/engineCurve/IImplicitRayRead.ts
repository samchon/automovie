/** A level's difference and derivatives at one place of a ray. */
export interface IImplicitRayRead {
  /** Field minus target level. */
  value: number;

  /** First derivative along the ray, per millimetre. No proof rests on it. */
  slope: number;

  /** Second derivative along the ray, per squared millimetre. */
  bend: number;

  /** Error the value may carry, with the rounding of a search that compares it. */
  noise: number;
}
