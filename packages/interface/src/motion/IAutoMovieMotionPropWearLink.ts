import type { IAutoMovieMotionPropWearBone } from "./IAutoMovieMotionPropWearBone";
import type { IAutoMovieMotionPropWearTarget } from "./IAutoMovieMotionPropWearTarget";

/** The tagged second end of a binding; saved records omit the tag. */
export type IAutoMovieMotionPropWearLink =
  | IAutoMovieMotionPropWearBone
  | IAutoMovieMotionPropWearTarget;
