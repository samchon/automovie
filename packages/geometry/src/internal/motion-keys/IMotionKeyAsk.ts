/** A value that the choice of a motion's keys waits for. */
export interface IMotionKeyAsk {
  /** The pose, or a fraction of the way to the next. */
  readonly pose: number;

  /**
   * The poses that the choice needs or may need next, the likeliest first.
   *
   * Solving them early changes no key. The list may repeat a pose, and it
   * holds the asked one too.
   */
  readonly ahead: () => Iterable<number>;
}
