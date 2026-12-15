import type { IAutoMovieProductionCheck } from "../scene/IAutoMovieProductionCheck";

/**
 * Criterion binding the latest published movie to its render report and
 * optional control receipts.
 *
 * A failed latest rendering cannot be satisfied by an earlier output in the
 * same directory. Verify transferred control image bytes against the frame
 * digests when required by the recipient.
 */
export interface IAutoMovieProductionCheckDelivery
  extends IAutoMovieProductionCheck.IBase {
  /** Routes to inspection of publication and retained control metadata. */
  readonly kind: "delivery";

  /**
   * Expected render subject in both the latest render report and any required
   * control record.
   */
  readonly subject: string;

  /**
   * Project-relative latest render report. The checker finds the published
   * video beside it using the video's recorded basename.
   */
  readonly report: string;

  /**
   * Optional required control passes in the adjacent control record. The
   * checker requires matching subject, movie digest, frame clock and per-pass
   * ordered digest contents.
   */
  readonly controls?: readonly string[];
}
