import type { IAutoMovieMotionHumanTargetGridNudged } from "./IAutoMovieMotionHumanTargetGridNudged";

/**
 * {@link IAutoMovieMotionHumanTargetGridNudged} as saved before its `type` tag.
 */
export interface IAutoMovieMotionHumanTargetGridSavedNudged extends Omit<
  IAutoMovieMotionHumanTargetGridNudged,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
