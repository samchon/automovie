/**
 * A production's loudness targets for its mixed and delivered soundtrack.
 *
 * Loudness is ITU-R BS.1770-5 gated integrated loudness in LUFS and true peak
 * is its Annex 2 estimate in dBTP, both as engine's `createLoudnessMeter`
 * measures them. Engine's `renderProductionSound` levels each dialogue line to
 * the dialogue target, brings the master to `integratedLufs` and limits its
 * true peak below `maximumTruePeakDbtp`; the delivery audit checks the decoded
 * delivered file against the same values. A production that declares none is
 * mixed and checked against `AutoMovieGeometryEbuR128Loudness` (EBU R 128:
 * −23 LUFS, 0.5 LU, −1 dBTP). The mixer refuses a negative tolerance and a
 * limiter value outside its range, naming the field.
 */
export interface IAutoMovieLoudnessIntent {
  /**
   * Integrated loudness target of the whole soundtrack in LUFS, such as −23 for
   * EBU R 128 or −24 for ATSC A/85.
   */
  integratedLufs: number;

  /**
   * Largest accepted distance in LU between the measured integrated loudness
   * and `integratedLufs`; nonnegative.
   *
   * @minimum 0
   */
  toleranceLu: number;

  /** Largest accepted true peak of the soundtrack in dBTP. */
  maximumTruePeakDbtp: number;

  /**
   * Integrated loudness each dialogue line is levelled to as placed, in LUFS;
   * absent, lines are levelled to `integratedLufs`.
   */
  dialogueLufs?: number;

  /**
   * How the master's true-peak limiter meets `maximumTruePeakDbtp`; a value it
   * leaves out keeps the mixer's own.
   */
  limiter?: IAutoMovieLoudnessIntent.ILimiter;
}

/** Companion types of the loudness intent. */
export namespace IAutoMovieLoudnessIntent {
  /** The margin and the speed of the master's look-ahead limiter. */
  export interface ILimiter {
    /**
     * How far below `maximumTruePeakDbtp` the limiter holds the master, in dB.
     * A lossy codec can raise the true peak of the delivered file above the
     * master's, so a lower bit rate needs a larger margin. Absent: 1.
     *
     * @minimum 0
     */
    marginDb?: number;

    /**
     * Time over which the gain falls in a straight ramp before a peak reaches
     * the ceiling, in seconds; 0 changes the gain at the peak itself. Absent:
     * 0.005.
     *
     * @minimum 0
     */
    attackSeconds?: number;

    /**
     * Time constant of the gain's exponential return after a peak, in seconds.
     * Absent: 0.1.
     *
     * @exclusiveMinimum 0
     */
    releaseSeconds?: number;
  }
}
