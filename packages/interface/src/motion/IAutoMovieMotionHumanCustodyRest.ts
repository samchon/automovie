import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/** Set down to rest on a surface or at a world pose. */
export interface IAutoMovieMotionHumanCustodyRest {
  type: "rest";
  /** The frame the prop's resting pose is taken in. */
  on: IAutoMovieMotionFrameTarget;
}
