import type { IAutoMovieMotionHumanContactWindowPersonBone } from "./IAutoMovieMotionHumanContactWindowPersonBone";

export interface IAutoMovieMotionHumanContactWindowSavedPersonBone extends Omit<
  IAutoMovieMotionHumanContactWindowPersonBone,
  "type"
> {
  type?: never;
}
