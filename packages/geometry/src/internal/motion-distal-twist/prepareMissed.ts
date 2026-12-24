import type {
  IAutoMovieJointPose,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type { AutoMovieGeometryMotionJointProjectionReader } from "../../motion/chain/AutoMovieGeometryMotionJointProjectionReader";
import type { IMiss } from "./IMiss";
import type { PairReader } from "./PairReader";

/**
 * Prepare how far the effector, clamped to its range, shows a local demand, and
 * in paired mode the projection it shows.
 */
export function prepareMissed(
  project: AutoMovieGeometryMotionJointProjectionReader,
  projectWithQuaternion: PairReader | undefined,
  composeEffector: AutoMovieGeometryKinematicsJointRotation.IComposer,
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
      miss: AutoMovieGeometryQuaternion.angleAfterNormalize(quaternion, local),
      projection: paired ? { local, joint, quaternion } : undefined,
    };
  };
}
