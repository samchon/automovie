import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
type IPreparedRigJoint = SharedKinematics.IPreparedRigJoint;

export interface IEditWrite {
  readonly joint: IPreparedRigJoint;
  readonly index: number;
}
