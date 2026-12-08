import type {
  IAutoMovieJointPose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IJacobianVariable } from "../kinematics/jacobian/IJacobianVariable";

/** One fixed coordinate's current world axis and origin. */
export type IDigitAxisReader = (
  joints: readonly IAutoMovieJointPose[],
  frames: IAutoMovieResolvedBones,
) => IJacobianVariable;
