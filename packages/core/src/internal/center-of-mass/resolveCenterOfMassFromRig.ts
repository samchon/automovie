import { AutoMovieGeometryRigOperations as Rig } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalProfile,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { massModelFromRest } from "./massModelFromRest";

export function resolveCenterOfMassFromRig(
  rig: IAutoMovieSkeletonPoseResolution.IRig,
  profile: IAutoMoviePhysicalProfile,
): IAutoMovieResolveCenterOfMass.IModel {
  return massModelFromRest(profile, Rig.preparedSkeletonRest(rig));
}
