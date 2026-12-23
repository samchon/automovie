import type { IAutoMovieMotionHumanClaspPartnerBone } from "./IAutoMovieMotionHumanClaspPartnerBone";

/**
 * A partner's bone hold saved before the hold was tagged.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanClaspSavedPartnerBone extends Omit<
  IAutoMovieMotionHumanClaspPartnerBone,
  "type"
> {
  /** Absent: the missing `contact` identifies the bone hold. */
  type?: never;
}
