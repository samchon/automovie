import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
type IPreparedRigJoint = SharedKinematics.IPreparedRigJoint;

export interface IEditBinding {
  readonly bone: AutoMovieHumanoidBone;
  readonly joint: IPreparedRigJoint;
  readonly demanded: boolean;
}
