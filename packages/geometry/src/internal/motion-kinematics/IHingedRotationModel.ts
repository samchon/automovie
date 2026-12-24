import type {
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import type { AutoMovieGeometryMotionDistalTwist } from "../../motion/chain/AutoMovieGeometryMotionDistalTwist";
import type { ISolution } from "../motion-distal-twist/ISolution";

/** The angle and twist projections shared by one limb's poses. */
export interface IHingedRotationModel {
  readonly effectorBasis: IAutoMovieJointAxes;
  readonly effectorFrame: IAutoMovieRestFrame | undefined;
  readonly restInverse: IAutoMovieQuaternion;
  readonly clampLower: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;
  readonly project: IAutoMoviePrepareJointRotationProjection.IProjector;
  readonly decomposeLower: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles;
  readonly composeLower: AutoMovieGeometryKinematicsJointRotation.IComposer;
  readonly untwisted: number | null;
  readonly twist:
    | ((request: AutoMovieGeometryMotionDistalTwist.IRequest) => ISolution)
    | null;
}
