import type { IAutoMovieMotionHumanTargetGridNudged } from "./IAutoMovieMotionHumanTargetGridNudged";

/**
 * {@link IAutoMovieMotionHumanTargetGridNudged} as saved before its `type` tag.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTargetGridSavedNudged extends Omit<
  IAutoMovieMotionHumanTargetGridNudged,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
