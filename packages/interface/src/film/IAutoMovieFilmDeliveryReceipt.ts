import type {
  IAutoMovieExportOutcome,
  IAutoMovieExportTimeline,
} from "../export";

/** Only an accepted transfer may publish. Sampled maxima remain distinct from bounds. */
export interface IAutoMovieFilmDeliveryReceipt {
  readonly type: "accepted";
  readonly outcomes: readonly IAutoMovieExportOutcome[];
  readonly losses: readonly IAutoMovieExportTimeline.ILoss[];
}
