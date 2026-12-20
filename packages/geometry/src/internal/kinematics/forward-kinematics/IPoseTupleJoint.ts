import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
type IPreparedRigJoint = SharedKinematics.IPreparedRigJoint;

/** A tuple joint's admission and its flat offset into the composed slots. */
export interface IPoseTupleJoint {
  /**
   * Direct scalar admission of clinical coordinates into a flat row buffer.
   */
  readonly admitInto: IPreparedRigJoint["admitInto"];

  /**
   * Four-scalar offset into the composed articulation buffer, or -1 if unreached.
   */
  readonly offset: number;
}
