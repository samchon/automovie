import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
export interface IEditWrite {
  readonly joint: IPreparedRigJoint;
  readonly index: number;
}

type IPreparedRigJoint = SharedKinematics.IPreparedRigJoint;
