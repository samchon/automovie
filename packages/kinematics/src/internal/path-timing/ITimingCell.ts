/** A time in which one piece of the timing passes one piece of a track one way. */
export interface ITimingCell {
  /** Number of the piece of the timing. */
  readonly piece: number;

  /** Number of the piece of the track. */
  readonly part: number;

  /** Whether the track goes to greater values. */
  readonly rises: boolean;

  /** Seconds since the begin of the piece of the timing. */
  readonly from: number;

  /** Seconds since the begin of the piece of the timing. */
  readonly to: number;
}
