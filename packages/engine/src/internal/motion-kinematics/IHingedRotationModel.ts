import type {
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import type { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";
import type { ISolution } from "../motion-distal-twist/ISolution";

/** The angle and twist projections shared by one limb's poses. */
export interface IHingedRotationModel {
  readonly effectorBasis: IAutoMovieJointAxes;
  readonly effectorFrame: IAutoMovieRestFrame | undefined;
  readonly restInverse: IAutoMovieQuaternion;
  readonly clampLower: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;
  readonly project: IAutoMoviePrepareJointRotationProjection.IProjector;
  readonly decomposeLower: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles;
  readonly composeLower: AutoMovieEngineKinematicsJointRotation.IComposer;
  readonly untwisted: number | null;
  readonly twist:
    | ((request: AutoMovieEngineMotionDistalTwist.IRequest) => ISolution)
    | null;
}
