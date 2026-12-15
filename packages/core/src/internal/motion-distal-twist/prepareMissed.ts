import type {
  IAutoMovieJointPose,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieCoreKinematicsJointRotation } from "../../kinematics/joint/AutoMovieCoreKinematicsJointRotation";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import type { AutoMovieCoreMotionJointProjectionReader } from "../../motion/retarget/AutoMovieCoreMotionJointProjectionReader";
import type { IMiss } from "./IMiss";
import type { PairReader } from "./PairReader";

/**
 * Prepare how far the effector, clamped to its range, shows a local demand, and
 * in paired mode the projection it shows.
 */
export function prepareMissed(
  project: AutoMovieCoreMotionJointProjectionReader,
  projectWithQuaternion: PairReader | undefined,
  composeEffector: AutoMovieCoreKinematicsJointRotation.IComposer,
  paired: boolean,
): (local: IAutoMovieQuaternion) => IMiss {
  const projection: (
    local: IAutoMovieQuaternion,
  ) => IAutoMoviePrepareJointRotationProjection.IProjection =
    projectWithQuaternion ??
    ((
      local: IAutoMovieQuaternion,
    ): IAutoMoviePrepareJointRotationProjection.IProjection => {
      const joint: IAutoMovieJointPose = project(local);
      return { joint, quaternion: composeEffector(joint) };
    });
  return (local: IAutoMovieQuaternion): IMiss => {
    const {
      joint,
      quaternion,
    }: IAutoMoviePrepareJointRotationProjection.IProjection = projection(local);
    return {
      miss: AutoMovieCoreQuaternion.angleAfterNormalize(quaternion, local),
      projection: paired ? { local, joint, quaternion } : undefined,
    };
  };
}
