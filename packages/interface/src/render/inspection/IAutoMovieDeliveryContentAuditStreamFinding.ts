import type { IAutoMovieDeliveryContentAudit } from "./IAutoMovieDeliveryContentAudit";

/** A failure to establish a stream's presence, coverage or timing. */
export interface IAutoMovieDeliveryContentAuditStreamFinding {
  /**
   * What failed: a commissioned stream is missing, the file has a sound track
   * that was not ordered, a sound track is not the one ordered in its place, the
   * coverage of a stream is not established, its decoded span does not cover the
   * commissioned presentation, or an observation is malformed.
   */
  kind:
    | "missing-stream"
    | "extra-stream"
    | "order-mismatch"
    | "uncovered"
    | "timing-mismatch"
    | "invalid-observation";

  /** Whether the file misses what was commissioned here. It is delivered either way. */
  blocking: boolean;

  /** The medium of the stream. */
  media: IAutoMovieDeliveryContentAudit.Media;

  /** The index of the stream in the file, when one was found. */
  streamIndex?: number;

  /** The role of the sound track, when one was ordered or the file states one. */
  role?: string;

  /** What failed, for the report. */
  reason: string;
}
