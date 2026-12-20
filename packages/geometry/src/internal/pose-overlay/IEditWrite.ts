import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
type IPreparedRigJoint = SharedKinematics.IPreparedRigJoint;

export interface IEditWrite {
  readonly joint: IPreparedRigJoint;
  readonly index: number;
}
