import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
export interface IEditBinding {
  readonly bone: AutoMovieHumanoidBone;
  readonly joint: IPreparedRigJoint;
  readonly demanded: boolean;
}

type IPreparedRigJoint = SharedKinematics.IPreparedRigJoint;
