import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";

/** A fixed world frame. */
export interface IAutoMovieMotionFrameTargetWorld {
  /** The variant. */
  type: "world";

  /** The frame, world metres. */
  transform: IAutoMovieRigidTransform;
}
