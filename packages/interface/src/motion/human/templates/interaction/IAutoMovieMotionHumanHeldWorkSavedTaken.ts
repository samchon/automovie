import type { IAutoMovieMotionHumanHeldWorkTaken } from "./IAutoMovieMotionHumanHeldWorkTaken";

/**
 * A take saved before the movement was tagged.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanHeldWorkSavedTaken extends Omit<
  IAutoMovieMotionHumanHeldWorkTaken,
  "type"
> {
  /** Absent from an untagged take. */
  type?: never;
}
