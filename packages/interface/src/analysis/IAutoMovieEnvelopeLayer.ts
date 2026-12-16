/**
 * One homogeneous layer; contributes `thickness / conductivity` m^2*K/W to its
 * assembly's series resistance.
 */
export interface IAutoMovieEnvelopeLayer {
  /** Stable layer identity, unique within its assembly. */
  id: string;

  /**
   * Thickness in metres; finite and strictly positive.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;

  /**
   * Thermal conductivity in W/(m*K); finite and strictly positive.
   *
   * @exclusiveMinimum 0
   */
  conductivity: number;
}
