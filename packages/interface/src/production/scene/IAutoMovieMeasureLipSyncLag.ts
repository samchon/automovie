/** Inputs and result of measuring how far a sound lies from a moving channel. */
export namespace IAutoMovieMeasureLipSyncLag {
  /**
   * One channel and the level of one sound over the same span of film frames.
   *
   * The channel is anything that moves with the sound: a jaw, a lip corner, the
   * mouth of a puppet or the lamp of a robot. A caller widens the span of the
   * sound by the `W = ceil(windowSeconds × fps)` frames searched on each side
   * and clips it to the film. `measureLipSyncLag` refuses series of different
   * lengths and a rate or a window that is not positive.
   */
  export interface IProps {
    /**
     * The drawn value of the channel on each frame, in the channel's own unit;
     * the measurement does not depend on its scale. It rises with the sound.
     * A frame on which it could not be read is null and takes no part.
     */
    channel: ArrayLike<number | null>;

    /** The level of the sound on each frame, as a linear RMS amplitude. */
    level: ArrayLike<number>;

    /**
     * Film frames per second.
     *
     * @exclusiveMinimum 0
     */
    fps: number;

    /**
     * Longest lag searched on each side, in seconds.
     *
     * @exclusiveMinimum 0
     */
    windowSeconds: number;

    /**
     * Peak correlation below which the two series are not taken to follow each
     * other, and the lag is no measurement.
     *
     * @minimum 0
     * @maximum 1
     */
    minimumCorrelation: number;
  }

  /**
   * The lag with the highest normalized cross-correlation and its verdict.
   *
   * Lag `k` pairs channel frame `t` with level frame `t + k`, so a positive lag
   * means the sound comes later than the movement. The pair passes when the lag
   * lies from −45 ms to +125 ms, the detectability thresholds of ITU-R
   * BT.1359-1 for sound ahead of and behind the picture, and fails outside
   * them. It is inconclusive when either series is constant over the window
   * (`constant`) or the peak correlation is below `minimumCorrelation`; the lag
   * fields then still report the best lag found, or 0 for a constant series.
   */
  export interface IResult {
    /**
     * The lag in frames, from −W to W.
     *
     * @multipleOf 1
     */
    lagFrames: number;

    /** The lag in milliseconds, `lagFrames × 1000 / fps`. */
    lagMilliseconds: number;

    /**
     * Peak mean product of the two standardized series over the overlapping
     * frames. Standardization uses the full window, so a shorter overlap can
     * give a score above one. A constant series gives zero.
     */
    correlation: number;

    /**
     * Frames the two series share at the reported lag: how many values the
     * correlation rests on. A constant series gives zero.
     *
     * @type int64
     * @minimum 0
     */
    samples: number;

    /**
     * Frames of the span on which the channel was not read.
     *
     * @type int64
     * @minimum 0
     */
    unread: number;

    /**
     * What does not change over the span and so leaves no lag to measure. Null
     * when both change. A channel that was read on fewer than two frames is constant.
     */
    constant: "channel" | "level" | "both" | null;

    /** Whether the lag lies inside the detectability window. */
    verdict: "pass" | "fail" | "inconclusive";
  }
}
