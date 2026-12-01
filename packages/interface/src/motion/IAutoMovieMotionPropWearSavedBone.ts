import type { IAutoMovieMotionPropWearBone } from "./IAutoMovieMotionPropWearBone";

export interface IAutoMovieMotionPropWearSavedBone extends Omit<
  IAutoMovieMotionPropWearBone,
  "type"
> {
  type?: never;
}
