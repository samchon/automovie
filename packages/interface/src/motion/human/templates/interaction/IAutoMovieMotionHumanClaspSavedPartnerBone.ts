import type { IAutoMovieMotionHumanClaspPartnerBone } from "./IAutoMovieMotionHumanClaspPartnerBone";

/** A partner's bone hold saved before the hold was tagged. */
export interface IAutoMovieMotionHumanClaspSavedPartnerBone extends Omit<
  IAutoMovieMotionHumanClaspPartnerBone,
  "type"
> {
  /** Absent: the missing `contact` identifies the bone hold. */
  type?: never;
}
