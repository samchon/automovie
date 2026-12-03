import type { IAutoMovieDeliveryContentAudit } from "./IAutoMovieDeliveryContentAudit";

/** The stream decoded in full, with its detectors' observations. */
export interface IAutoMovieDeliveryContentAuditDecodedStream {
  /** The stream's coverage was established. */
  success: true;

  /** The stream's index in the file. */
  index: number;

  /** The first decoded frame or sample. */
  start: IAutoMovieDeliveryContentAudit.ITimestamp;

  /** The end of the last decoded frame or sample. */
  end: IAutoMovieDeliveryContentAudit.ITimestamp;

  /**
   * Whether the decoded presentation grid or sample coverage has no gap from
   * `start` to `end`.
   */
  continuous: boolean;
  /** Decoded audio sample rate in Hz. Required for audio. */
  sampleRate?: number;
  /**
   * Decoded audio samples after the end the container presents, all within
   * the final codec frame. They are excluded from `end` and from the
   * observations.
   */
  trailingPadding?: number;
  /**
   * Audio only: BS.1770-5 integrated loudness in LUFS and true peak in dBTP
   * of the presented decoded samples, measured by engine's
   * `createLoudnessMeter`; each is null when the samples have none. Absent
   * when the host did not measure it.
   */
  loudness?: IAutoMovieDeliveryContentAudit.IDecodedLoudness;

  /** Every interval the detectors reported, in time order. */
  observations: readonly IAutoMovieDeliveryContentAudit.IObservation[];
}
