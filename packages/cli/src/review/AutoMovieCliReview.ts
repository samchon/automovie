import type { AutoMovieCliReviewTypes } from "./AutoMovieCliReviewTypes";
import type { IAutoMovieCliReviewObservation } from "./IAutoMovieCliReviewObservation";
import { readReviewOptions } from "../internal/review/readReviewOptions";
import { runReviewCommand } from "../internal/review/runReviewCommand";
import { reviewPublishedFile } from "../internal/review/reviewPublishedFile";
import { recordReviewPlayback } from "../internal/review/recordReviewPlayback";
import { readReviewObservation } from "../internal/review/readReviewObservation";

/** Public operations for Inspector playback and file-bound review receipts. */
export namespace AutoMovieCliReview {
  /**
   * Command options admitted by `readOptions`, written `--<name>`; the
   * command takes no other.
   */
  export const OPTIONS: readonly string[] = [
    "url",
    "seconds",
    "out",
    "file",
    "mark",
    "at",
    "from",
    "to",
    "note",
    "reviewer",
    "decision",
    "viewed",
    "pick",
    "module",
    "props",
  ];

  /** Admit exactly one Inspector recording or file-bound review request. */
  export function readOptions(
    values: ReadonlyMap<string, string>,
  ): AutoMovieCliReviewTypes.Options {
    return readReviewOptions(values);
  }

  /** Run the `automovie review` command. */
  export async function review(
    props: AutoMovieCliReviewTypes.ReviewProps,
  ): Promise<number> {
    return runReviewCommand(props);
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
  export async function reviewFile(
    props: AutoMovieCliReviewTypes.ReviewFileProps,
  ): Promise<IAutoMovieCliReviewObservation> {
    return reviewPublishedFile(props);
  }

  /** Record real-time playback of an Inspector page. */
  export async function recordPlayback(
    props: AutoMovieCliReviewTypes.PlaybackProps,
  ): Promise<AutoMovieCliReviewTypes.PlaybackRecord> {
    return recordReviewPlayback(props);
  }

  /** Admit one stored review receipt and its selected scope. */
  export function readObservation(
    value: unknown,
  ): IAutoMovieCliReviewObservation {
    return readReviewObservation(value);
  }
}
