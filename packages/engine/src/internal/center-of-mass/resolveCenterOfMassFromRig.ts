import type { IAutoMoviePhysicalProfile, IAutoMovieResolveCenterOfMass, IAutoMovieSkeletonPoseResolution } from "@automovie/interface";

import { preparedSkeletonRest } from "../kinematics/forward-kinematics/preparedSkeletonRest";
import { massModelFromRest } from "./massModelFromRest";

export function resolveCenterOfMassFromRig(
  rig: IAutoMovieSkeletonPoseResolution.IRig,
  profile: IAutoMoviePhysicalProfile,
): IAutoMovieResolveCenterOfMass.IModel {
  return massModelFromRest(
    profile,
    preparedSkeletonRest(rig),
  );
}
