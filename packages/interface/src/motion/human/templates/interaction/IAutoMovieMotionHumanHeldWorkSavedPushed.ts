import type { IAutoMovieMotionHumanHeldWorkPushed } from "./IAutoMovieMotionHumanHeldWorkPushed";

/**
 * A push saved before the movement was tagged.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanHeldWorkSavedPushed extends Omit<
  IAutoMovieMotionHumanHeldWorkPushed,
  "type"
> {
  /** Absent from an untagged push. */
  type?: never;
}
