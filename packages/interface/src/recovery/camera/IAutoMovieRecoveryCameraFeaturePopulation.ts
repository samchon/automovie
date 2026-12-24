/**
 * Detector counts for one admitted RGB image, from response maxima through
 * retained normalized descriptors.
 */
export interface IAutoMovieRecoveryCameraFeaturePopulation {
  /** Original capture ID of the image whose detector counts are reported. */
  viewId: string;

  /** Name of the extractor that observed the features. */
  extractor: string;

  /** Extrema of the detector's response before localization and orientation. */
  rawResponses: number;

  /**
   * Localized and oriented candidates entering adaptive spatial
   * suppression.
   */
  validCandidates: number;

  /** Candidates selected under the feature cap before descriptor evaluation. */
  selectedBeforeDescriptor: number;

  /** Retained nonzero normalized descriptors available for matching. */
  observedDescriptors: number;

  /**
   * Selected candidates omitted because their descriptor gradient norm did not
   * resolve.
   */
  zeroDescriptors: number;
}
