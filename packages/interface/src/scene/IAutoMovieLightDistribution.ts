/**
 * The luminous intensity of a lamp by direction, as a photometric file states
 * it. Between the stated angles it is linear, and beyond the last polar angle
 * there is no light.
 */
export interface IAutoMovieLightDistribution {
  /** Angles from the light's own -Z in degrees, from 0 to 180, ascending. */
  polar: readonly number[];

  /**
   * Angles about that axis in degrees, from the light's +X toward its +Y, within
   * [0, 360), ascending. Absent, the lamp is alike all around and has one row.
   */
  azimuth?: readonly number[];

  /**
   * Shares of the light's intensity: one row for each azimuth, one number for
   * each polar angle. A file in candela is divided by the intensity that the light
   * states.
   */
  shares: readonly (readonly number[])[];
}
