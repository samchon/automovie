/** Pass along a wall under a window, the head below its sill. */
export interface IAutoMovieMotionHumanCoverWindow {
  /** Discriminant: a window passage. */
  kind: "window";

  /** Subject of the fixed window prop. */
  window: string;

  /**
   * Where to stop past the window from its middle, metres; positive toward
   * its right end as seen facing it from the room's side.
   */
  along: number;
}
