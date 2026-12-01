import type { IAutoMovieMotionHumanPutDownBone } from "./IAutoMovieMotionHumanPutDownBone";

export interface IAutoMovieMotionHumanPutDownSavedBone extends Omit<
  IAutoMovieMotionHumanPutDownBone,
  "type"
> {
  type?: never;
}
