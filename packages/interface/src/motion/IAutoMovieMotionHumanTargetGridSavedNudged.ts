import type { IAutoMovieMotionHumanTargetGridNudged } from "./IAutoMovieMotionHumanTargetGridNudged";

export interface IAutoMovieMotionHumanTargetGridSavedNudged extends Omit<
  IAutoMovieMotionHumanTargetGridNudged,
  "type"
> {
  type?: never;
}
