/** A selected occurrence in a named performance track. */
export interface IAutoMovieMotionBeat {
  readonly type: "cue";
  readonly track: string;
  readonly event: string;
  /**
   * Zero-based occurrence of this event.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly index: number;
  /** Signed film seconds after the selected occurrence. Omission means no offset. */
  readonly offset?: number;
}
