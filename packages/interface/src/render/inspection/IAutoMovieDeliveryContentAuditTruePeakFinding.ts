/** The delivered audio's true peak exceeds its maximum. */
export interface IAutoMovieDeliveryContentAuditTruePeakFinding {
  /** True peak over the maximum. */
  kind: "true-peak";

  /** Sound above its true peak always misses what was commissioned. */
  blocking: true;

  /** True peak is measured in the audio. */
  media: "audio";

  /** The index of the audio stream in the file. */
  streamIndex: number;

  /** The role of the sound track, when one was ordered or the file states one. */
  role?: string;

  /** The measured true peak, dBTP. */
  measuredDbtp: number;

  /** The largest true peak allowed, dBTP. */
  maximumDbtp: number;

  /** What failed, for the report. */
  reason: string;
}
