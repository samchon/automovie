import type { IAutoMovieDeliveryContentAudit } from "./IAutoMovieDeliveryContentAudit";

/** A failure to establish a stream's presence, coverage or timing. */
export interface IAutoMovieDeliveryContentAuditStreamFinding {
  /**
   * What failed: a commissioned stream is missing, its coverage is not
   * established, its decoded span does not cover the commissioned
   * presentation, or an observation is malformed.
   */
  kind:
    | "missing-stream"
    | "uncovered"
    | "timing-mismatch"
    | "invalid-observation";

  /** Whether the file misses what was commissioned here. It is delivered either way. */
  blocking: boolean;

  /** The medium of the stream. */
  media: IAutoMovieDeliveryContentAudit.Media;

  /** The index of the stream in the file, when one was found. */
  streamIndex?: number;

  /** What failed, for the report. */
  reason: string;
}
