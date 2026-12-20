import type { AutoMovieGeometryKinematicsJointRotation } from "@automovie/geometry";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { AutoMovieCoreMotionDistalTwist } from "../../motion/evaluation/AutoMovieCoreMotionDistalTwist";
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
    | ((request: AutoMovieCoreMotionDistalTwist.IRequest) => ISolution)
    | null;
}
