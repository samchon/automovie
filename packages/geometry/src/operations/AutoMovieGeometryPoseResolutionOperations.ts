import { alternateRigJointAngles as internalAlternateRigJointAngles } from "../internal/pose-resolution/alternateRigJointAngles";
import { jointFollowTurn as internalJointFollowTurn } from "../internal/pose-resolution/jointFollowTurn";
import { listJointFollows as internalListJointFollows } from "../internal/pose-resolution/listJointFollows";
import { prepareFollowPose as internalPrepareFollowPose } from "../internal/pose-resolution/prepareFollowPose";
import { prepareJointToQuaternion as internalPrepareJointToQuaternion } from "../internal/pose-resolution/prepareJointToQuaternion";
import { readJointTurn as internalReadJointTurn } from "../internal/pose-resolution/readJointTurn";
import { settleJointFollows as internalSettleJointFollows } from "../internal/pose-resolution/settleJointFollows";

/** Shared pose resolution operations. */
export namespace AutoMovieGeometryPoseResolutionOperations {
  export const alternateRigJointAngles = internalAlternateRigJointAngles;
  export const jointFollowTurn = internalJointFollowTurn;
  export const listJointFollows = internalListJointFollows;
  export const prepareFollowPose = internalPrepareFollowPose;
  export const prepareJointToQuaternion = internalPrepareJointToQuaternion;
  export const readJointTurn = internalReadJointTurn;
  export const settleJointFollows = internalSettleJointFollows;
}
