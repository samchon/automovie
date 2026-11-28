import type { IAutoMovieCaptionGraphemeSegmentationIdentity } from "./IAutoMovieCaptionGraphemeSegmentationIdentity";

/**
 * Profile-backed verdict or explicit measure-only outcome for one caption cue.
 * Missing profiles and segmentation mismatches retain measurements without a
 * verdict.
 */
export type IAutoMovieCaptionReadabilityOutcome =
  | IAutoMovieCaptionReadabilityOutcome.IEvaluated
  | IAutoMovieCaptionReadabilityOutcome.INotRun;

/** Named shapes of `IAutoMovieCaptionReadabilityOutcome`. */
export namespace IAutoMovieCaptionReadabilityOutcome {
  /** The success variant of `IAutoMovieCaptionReadabilityOutcome`. */
  export interface IEvaluated {
    /** Profile-backed evaluation completed. */
    success: true;

    /** Exact production profile id. */
    profile: string;

    /** Complete segmentation identity selected by the production profile. */
    segmentation: IAutoMovieCaptionGraphemeSegmentationIdentity;

    /**
     * Whether every applicable boundary passed; a null preceding gap skips the
     * minimum-gap check.
     */
    passed: boolean;

    /** Stable names of boundaries exceeded by this cue. */
    breaches: Array<
      | "graphemes-per-second"
      | "lines-per-cue"
      | "graphemes-per-line"
      | "duration-frames"
      | "gap-frames"
    >;
  }

  /**
   * The `success: false` variant of `IAutoMovieCaptionReadabilityOutcome`: no
   * verdict was run.
   */
  export interface INotRun {
    /** No production profile judged the measurement. */
    success: false;

    /** Requested segmentation identity, or null when no profile was declared. */
    segmentation: IAutoMovieCaptionGraphemeSegmentationIdentity | null;

    /** Exact reason a verdict was not computed. */
    reason:
      | "caption-readability-profile-not-declared"
      | "caption-grapheme-segmentation-unsupported";
  }
}
