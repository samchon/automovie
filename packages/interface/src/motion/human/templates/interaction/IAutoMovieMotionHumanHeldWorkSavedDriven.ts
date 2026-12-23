import type { IAutoMovieMotionHumanHeldWorkDriven } from "./IAutoMovieMotionHumanHeldWorkDriven";

/**
 * A drive saved before the movement was tagged.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanHeldWorkSavedDriven extends Omit<
  IAutoMovieMotionHumanHeldWorkDriven,
  "type"
> {
  /** Absent from an untagged drive. */
  type?: never;
}
