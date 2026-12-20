import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
type IPreparedRigJoint = SharedKinematics.IPreparedRigJoint;

export interface IEditBinding {
  readonly bone: AutoMovieHumanoidBone;
  readonly joint: IPreparedRigJoint;
  readonly demanded: boolean;
}
