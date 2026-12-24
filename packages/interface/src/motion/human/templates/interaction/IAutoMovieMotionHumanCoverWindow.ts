/**
 * Pass along a wall under a window, the head below its sill.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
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
