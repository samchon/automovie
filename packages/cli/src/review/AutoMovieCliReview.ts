import type { AutoMovieCliReviewTypes } from "./AutoMovieCliReviewTypes";
import type { IAutoMovieCliReviewObservation } from "./IAutoMovieCliReviewObservation";
import { AUTOMOVIE_REVIEW_OPTIONS } from "./internal/AUTOMOVIE_REVIEW_OPTIONS";
import { readReviewObservation } from "./internal/readReviewObservation";
import { readReviewOptions } from "./internal/readReviewOptions";
import { recordPlaybackImplementation } from "./internal/recordPlaybackImplementation";
import { reviewFileImplementation } from "./internal/reviewFileImplementation";
import { reviewProduction } from "./internal/reviewProduction";

/** Public operations for Inspector playback and file-bound review receipts. */
export namespace AutoMovieCliReview {
  /** Command options admitted by `readOptions`. */
  export const OPTIONS: readonly string[] = AUTOMOVIE_REVIEW_OPTIONS;

  /** Admit exactly one Inspector recording or file-bound review request. */
  export function readOptions(
    values: ReadonlyMap<string, string>,
  ): AutoMovieCliReviewTypes.Options {
    return readReviewOptions(values);
  }

  /** Run the `automovie review` command. */
  export function review(
    props: AutoMovieCliReviewTypes.ReviewProps,
  ): Promise<number> {
    return reviewProduction(props);
  }

  /**
   * Create, explicitly rebind or replay a review mark for a published file.
   *
   * A mark or rebind with points to pick, the operation's `pick` or the earlier
   * mark's, draws one capture cell of the published subject from its module
   * through `capture`, by default the production's own `automovie capture`. The
   * cell is the `film` view at the first observed frame's presentation time, or
   * at the requested second without a native grid. The receipt then holds its
   * picks with the record's path and SHA-256, scoped as `current-source`: they
   * describe the production as it builds now, not proven to be the source that
   * drew the delivered bytes. A pick over an interval, without a module, or
   * with a point the request parser refuses is rejected before any receipt is
   * written.
   *
   * @param props The operation, the production root, the environment and an
   *   optional pick capture.
   * @returns The receipt written, or the replayed one.
   */
  export function reviewFile(
    props: AutoMovieCliReviewTypes.ReviewFileProps,
  ): Promise<IAutoMovieCliReviewObservation> {
    return reviewFileImplementation(props);
  }

  /** Record real-time playback of an Inspector page. */
  export function recordPlayback(
    props: AutoMovieCliReviewTypes.PlaybackProps,
  ): Promise<AutoMovieCliReviewTypes.PlaybackRecord> {
    return recordPlaybackImplementation(props);
  }

  /** Admit one stored review receipt and its selected scope. */
  export function readObservation(
    value: unknown,
  ): IAutoMovieCliReviewObservation {
    return readReviewObservation(value);
  }
}
