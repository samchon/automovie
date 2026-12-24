/**
 * The `kind: "octave-bands-v1"` variant of `spectral` of
 * `IAutoMovieSoundPropagationProfile`: the loss of the medium for each of
 * several bands, such as the octave bands that ISO 9613 tabulates for air.
 *
 * Between two centres the loss in decibels is interpolated over the logarithm of
 * the frequency. Below the first and above the last centre it stays that
 * band's.
 */
export interface IAutoMovieSoundOctaveBandAbsorption {
  /** One loss for each band, applied by one filter without added delay. */
  kind: "octave-bands-v1";

  /**
   * The bands by rising frequency.
   *
   * @minItems 1
   */
  bands: readonly IAutoMovieSoundOctaveBandAbsorption.IBand[];
}

/** Members of the absorption by bands. */
export namespace IAutoMovieSoundOctaveBandAbsorption {
  /** The loss of one band. */
  export interface IBand {
    /**
     * Centre frequency in hertz, above the centre before it.
     *
     * @exclusiveMinimum 0
     */
    hz: number;

    /**
     * Loss in decibels for each metre of the path.
     *
     * @minimum 0
     */
    absorptionDbPerMeter: number;
  }
}
