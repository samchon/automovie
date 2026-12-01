import type { IAutoMovieMotionPropWearTarget } from "./IAutoMovieMotionPropWearTarget";

export interface IAutoMovieMotionPropWearSavedTarget extends Omit<
  IAutoMovieMotionPropWearTarget,
  "type"
> {
  type?: never;
}
