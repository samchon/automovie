import type { IAutoMovieRecoveryImageFeaturesExtraction } from "..";
import type { IAutoMovieRecoveryTrackPair } from "./IAutoMovieRecoveryTrackPair";

/**
 * Completed feature extraction and pairwise matching for an admitted camera
 * set. The result keeps source order and counts the descriptor comparisons
 * actually performed.
 */
export interface IAutoMovieRecoveryCameraSetObservation {
  /** One retained feature population per admitted view, in source order. */
  features: IAutoMovieRecoveryImageFeaturesExtraction.IResult[];

  /** One record per unordered view pair, with both authored search directions. */
  pairs: (readonly IAutoMovieRecoveryTrackPair[])[number][];

  /**
   * Total actual descriptor comparisons in eligible directed searches across
   * the set.
   */
  descriptorComparisons: number;
}
