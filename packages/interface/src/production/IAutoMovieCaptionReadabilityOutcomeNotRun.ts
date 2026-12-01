import type { IAutoMovieCaptionGraphemeSegmentationIdentity } from "./IAutoMovieCaptionGraphemeSegmentationIdentity";

/**
 * The `success: false` variant of `IAutoMovieCaptionReadabilityOutcome`: no
 * verdict was run.
 */
export interface IAutoMovieCaptionReadabilityOutcomeNotRun {
  /** No production profile judged the measurement. */
  success: false;

  /** Requested segmentation identity, or null when no profile was declared. */
  segmentation: IAutoMovieCaptionGraphemeSegmentationIdentity | null;

  /** Exact reason a verdict was not computed. */
  reason:
    | "caption-readability-profile-not-declared"
    | "caption-grapheme-segmentation-unsupported";
}
