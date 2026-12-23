/** A level's difference and derivatives at one place of a ray. */
export interface IImplicitRayRead {
  /** Field minus target level. */
  value: number;

  /** First derivative along the ray, per millimetre. */
  slope: number;

  /** Second derivative along the ray, per squared millimetre. */
  bend: number;

  /** Rounding error the value may carry. */
  noise: number;
}
