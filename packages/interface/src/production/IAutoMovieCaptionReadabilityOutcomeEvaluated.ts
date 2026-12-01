import type { IAutoMovieCaptionGraphemeSegmentationIdentity } from "./IAutoMovieCaptionGraphemeSegmentationIdentity";

/** The success variant of `IAutoMovieCaptionReadabilityOutcome`. */
export interface IAutoMovieCaptionReadabilityOutcomeEvaluated {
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
