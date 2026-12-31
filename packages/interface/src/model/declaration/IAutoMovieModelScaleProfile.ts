/** A dimensionless scale varying linearly between successive samples. */
export interface IAutoMovieModelScaleProfile {
  /**
   * Positions in strictly increasing order and the positive scale at each.
   * Both values are unitless. Every requested position must lie between
   * the first and last samples, including the endpoints.
   *
   * @minItems 2
   */
  readonly samples: readonly (readonly [at: number, scale: number])[];
}
