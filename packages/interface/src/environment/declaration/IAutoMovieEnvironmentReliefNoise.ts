/**
 * Fractal gradient noise about a mean height, from the environment's seed. One
 * octave gives gentle swells, and more add detail.
 */
export interface IAutoMovieEnvironmentReliefNoise {
  /** Discriminator. */
  type: "noise";

  /** Mean height, metres; 0 when absent. */
  height?: number;

  /**
   * Greatest deviation from the mean, metres.
   *
   * @exclusiveMinimum 0
   */
  amplitude: number;

  /**
   * Wavelength of the first octave, metres. Every further octave halves it.
   *
   * @exclusiveMinimum 0
   */
  wavelength: number;

  /**
   * Number of octaves.
   *
   * @type uint32
   * @minimum 1
   * @maximum 8
   */
  octaves: number;

  /**
   * Amplitude of each octave over the one before it.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  roughness: number;
}
