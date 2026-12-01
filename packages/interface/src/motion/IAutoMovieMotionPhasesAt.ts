/**
 * A phase pinned to end at an action second, such as a catch's contact at an
 * intercept's second or a beat matched to a partner's. The manner never
 * varies it, so the phases before it absorb their manner and it still ends
 * there.
 */
export interface IAutoMovieMotionPhasesAt {
  /** The variant's tag. */
  type: "at";

  /**
   * The second the phase ends at, since the action's start; at or after the
   * second it opens.
   */
  seconds: number;
}
