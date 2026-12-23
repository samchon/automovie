import type { IAutoMovieMotionHumanHeldWorkPlaced } from "./IAutoMovieMotionHumanHeldWorkPlaced";

/**
 * A placement saved before the movement was tagged.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanHeldWorkSavedPlaced extends Omit<
  IAutoMovieMotionHumanHeldWorkPlaced,
  "type"
> {
  /** Absent from an untagged placement. */
  type?: never;
}
