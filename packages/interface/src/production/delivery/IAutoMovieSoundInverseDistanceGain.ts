/**
 * The `kind: "inverse-distance-v1"` variant of `distanceGain` of
 * `IAutoMovieSoundPropagationProfile`: the pressure of a point source in a free
 * field, `referenceMeters / max(distance, referenceMeters)`.
 */
export interface IAutoMovieSoundInverseDistanceGain {
  /** The free-field law of a point source, 6 dB for each doubling. */
  kind: "inverse-distance-v1";

  /**
   * Distance in metres at which a source is heard at its own level, for each
   * source that declares none in `IAutoMovieEventSound.referenceMeters`.
   *
   * @exclusiveMinimum 0
   */
  referenceMeters: number;
}
