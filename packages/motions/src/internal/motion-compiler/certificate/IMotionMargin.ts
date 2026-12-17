/**
 * A signed distance to a limit that must not become negative, such as the gap
 * between two shapes, the reach a limb has left or a joint's room in its range.
 */
export interface IMotionMargin<State> {
  /**
   * The margin in a state, never above the true one, so it includes the
   * measurement's error.
   */
  read: (state: State, time: number) => number;

  /**
   * The margin's greatest rate of change over a closed span, per second and
   * never below the true one. A shorter span never has a greater bound.
   * Infinity states that none is known.
   */
  rate: (start: number, end: number) => number;

  /** The change below which a span stays undecided, in the margin's unit. */
  resolution: number;
}
