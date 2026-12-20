import { alternateRigJointAngles as internalAlternateRigJointAngles } from "../internal/pose-resolution/alternateRigJointAngles";
import { prepareJointToQuaternion as internalPrepareJointToQuaternion } from "../internal/pose-resolution/prepareJointToQuaternion";

/** Shared pose resolution operations. */
export namespace AutoMovieGeometryPoseResolutionOperations {
  export const alternateRigJointAngles = internalAlternateRigJointAngles;
  export const prepareJointToQuaternion = internalPrepareJointToQuaternion;
}
