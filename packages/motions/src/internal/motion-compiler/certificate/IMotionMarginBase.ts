/** What every margin states, whatever bounds its change. */
export interface IMotionMarginBase<State> {
  /**
   * The margin in a state, never above the true one, so it includes the
   * measurement's error.
   */
  read: (state: State, time: number) => number;

  /** The change below which a span stays undecided, in the margin's unit. */
  resolution: number;
}
