/** The `kind: "noise"` variant of `Relief`. */
export interface IAutoMovieTerrainRecipeReliefNoise {
  /**
   * Seeded fractal gradient noise around a mean height, which does not
   * repeat. The compiler samples the engine's two-dimensional fractal
   * noise at local plan coordinates divided by `wavelength`, seeded from the
   * entry's seed and the id `relief`.
   */
  kind: "noise";
  /** Mean offset in metres from the terrain origin. The default is zero. */
  height?: number;
  /**
   * Greatest vertical deviation from the mean in metres, strictly positive.
   * The ground stays within the mean plus or minus this.
   *
   * @exclusiveMinimum 0
   */
  amplitude: number;
  /**
   * Wavelength of the first, coarsest octave in metres, strictly positive.
   *
   * @exclusiveMinimum 0
   */
  wavelength: number;
  /**
   * Number of octaves, an integer from 1 to 8; each halves the previous
   * wavelength. The default is 4. More octaves add finer detail and need a
   * finer height lattice.
   *
   * @minimum 1
   * @maximum 8
   * @multipleOf 1
   */
  octaves?: number;
  /**
   * Amplitude ratio between successive octaves, strictly between 0 and 1. The
   * default is 0.5.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  roughness?: number;
}
