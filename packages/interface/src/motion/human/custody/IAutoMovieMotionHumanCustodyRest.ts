import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/** Set down to rest on a surface or at a world pose. */
export interface IAutoMovieMotionHumanCustodyRest {
  /** The variant's tag: `rest`. */
  type: "rest";
  /** The frame the prop's resting pose is taken in. */
  on: IAutoMovieMotionFrameTarget;
}
