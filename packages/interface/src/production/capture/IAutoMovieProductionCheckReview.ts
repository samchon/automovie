import type { IAutoMovieProductionCheck } from "../scene/IAutoMovieProductionCheck";

/**
 * Criterion requiring a recorded observation of specific current delivered
 * bytes over a frame interval.
 *
 * The receipt must report a named reviewer, the requested activity and a
 * decision. Playback and listening also require a continuous reported time
 * span covering the full requested frame range.
 */
export interface IAutoMovieProductionCheckReview
  extends IAutoMovieProductionCheck.IBase {
  /**
   * Routes to verification of an existing review receipt and its referenced
   * video bytes.
   */
  readonly kind: "review";

  /** Project-relative observation file to read for the named review. */
  readonly observation: string;

  /**
   * Project-relative video path whose current bytes must match the review
   * receipt.
   */
  readonly file: string;

  /** Expected render subject in the review observation. */
  readonly subject: string;

  /**
   * Required activity, matched exactly to still, playback or listening in the
   * observation.
   */
  readonly viewed: "still" | "playback" | "listening";

  /**
   * Required frame interval using zero-based start and exclusive end. Still
   * review can satisfy one frame.
   */
  readonly frames: IAutoMovieProductionCheck.IReviewFrames;

  /**
   * Optional cut occurrence that must match the receipt's resolved edit entry
   * ordinal and shot ID.
   */
  readonly occurrence?: IAutoMovieProductionCheck.IReviewOccurrence;
}
