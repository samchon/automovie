/** The delivered audio's integrated loudness failed its target. */
export interface IAutoMovieDeliveryContentAuditLoudnessFinding {
  /** Integrated loudness outside the tolerance, or not measured. */
  kind: "loudness";

  /** A loudness finding always blocks delivery. */
  blocking: true;

  /** Loudness is measured in the audio. */
  media: "audio";

  /** The index of the audio stream in the file. */
  streamIndex: number;
  /**
   * Measured LUFS, or null when no block passed the absolute gate or nothing
   * was measured.
   */
  measuredLufs: number | null;

  /** The target integrated loudness, LUFS. */
  targetLufs: number;

  /** The tolerance either side of the target, LU. */
  toleranceLu: number;

  /** What failed, for the report. */
  reason: string;
}
