import type { IAutoMovieDeliveryContentAudit } from "./IAutoMovieDeliveryContentAudit";

/** A detector interval reconciled with authorship. */
export interface IAutoMovieDeliveryContentAuditContentFinding {
  /** Discriminator: a content finding. */
  kind: "content";

  /** How the interval relates to authorship. */
  outcome: IAutoMovieDeliveryContentAudit.Outcome;

  /** Whether the file misses what was commissioned here. It is delivered either way. */
  blocking: boolean;

  /** The medium the interval was measured in. */
  media: IAutoMovieDeliveryContentAudit.Media;

  /** The index of the stream in the file. */
  streamIndex: number;

  /** The role of the sound track, when one was ordered or the file states one. */
  role?: string;

  /** The detector that reported the interval. */
  detector: IAutoMovieDeliveryContentAudit.Detector;

  /** The interval's first frame or sample. */
  start: IAutoMovieDeliveryContentAudit.ITimestamp;

  /** The first frame or sample after the interval. */
  end: IAutoMovieDeliveryContentAudit.ITimestamp;
  /**
   * Delivery frame containing the start of a video finding. Audio uses its
   * own clock.
   */
  firstOutputFrame?: number;
}
