/** The `kind: "rolling"` variant of `Relief`. */
export interface IAutoMovieTerrainRecipeReliefRolling {
  /**
   * Bounded seeded swells around a mean height: one octave of the gradient
   * noise of `kind: "noise"`.
   */
  kind: "rolling";
  /** Mean offset in metres from the terrain origin. The default is zero. */
  height?: number;
  /**
   * Maximum vertical deviation from the mean in metres, strictly positive.
   *
   * @exclusiveMinimum 0
   */
  amplitude: number;
  /**
   * Wavelength of the swells in metres, strictly positive.
   *
   * @exclusiveMinimum 0
   */
  wavelength: number;
}
