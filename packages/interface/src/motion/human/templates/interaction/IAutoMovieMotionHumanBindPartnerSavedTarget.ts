import type { IAutoMovieMotionHumanBindPartnerTarget } from "./IAutoMovieMotionHumanBindPartnerTarget";

/**
 * {@link IAutoMovieMotionHumanBindPartnerTarget} as saved before its `type`
 * tag.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBindPartnerSavedTarget extends Omit<
  IAutoMovieMotionHumanBindPartnerTarget,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
