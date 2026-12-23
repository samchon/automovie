import type { IAutoMovieMotionHumanTargetGridGrid } from "./IAutoMovieMotionHumanTargetGridGrid";

/**
 * A place by its three grid names, tagged.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTargetGridGridPlace extends Omit<
  IAutoMovieMotionHumanTargetGridGrid,
  "type"
> {
  /** Discriminant of the grid place. */
  type: "grid";
}
