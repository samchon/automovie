
import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A grip target on a candidate loop frame.
 */
export type ReadOverheadHandGapTarget = (
  frame: IAutoMovieRigidTransform,
) => IAutoMovieMotionHumanArmTarget.ITarget;
