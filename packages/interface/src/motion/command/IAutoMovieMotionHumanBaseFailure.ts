/** Projection of the clock when the base refuses but supplies a playable prefix. */
export interface IAutoMovieMotionHumanBaseFailure {
  /**
   * Keep all planned events, only the events through the admitted end
   * (inclusive), or none. The base's own events are independent.
   */
  readonly events: "all" | "throughEnd" | "none";

  /** Keep the original variation uses. Omission discards them. */
  readonly uses?: true;
}
