import { prepareResolveLookAt as internalPrepareResolveLookAt } from "../internal/gaze-aim/prepareResolveLookAt";
import { clampHelperPose as internalClampHelperPose } from "../internal/helper-joints/clampHelperPose";
import { prepareResolveHelperFollow as internalPrepareResolveHelperFollow } from "../internal/helper-joints/prepareResolveHelperFollow";
import { prepareAddJointMotions as internalPrepareAddJointMotions } from "../internal/joint-motions/prepareAddJointMotions";
import type { IOwnedJointClamp as internalIOwnedJointClamp } from "../internal/joint-rom/IOwnedJointClamp";
import { borrowClampJoint as internalBorrowClampJoint } from "../internal/joint-rom/borrowClampJoint";
import { clampJointToSkeletonOwnsConstraint as internalClampJointToSkeletonOwnsConstraint } from "../internal/joint-rom/clampJointToSkeletonOwnsConstraint";
import { declareOwnedClamp as internalDeclareOwnedClamp } from "../internal/joint-rom/declareOwnedClamp";
import { prepareClampJointRom as internalPrepareClampJointRom } from "../internal/joint-rom/prepareClampJointRom";
import { prepareClampJointRomValues as internalPrepareClampJointRomValues } from "../internal/joint-rom/prepareClampJointRomValues";
import { prepareClampJointToSkeleton as internalPrepareClampJointToSkeleton } from "../internal/joint-rom/prepareClampJointToSkeleton";
import { prepareClampJointToSkeletonOf as internalPrepareClampJointToSkeletonOf } from "../internal/joint-rom/prepareClampJointToSkeletonOf";
import { prepareClampJointToSkeletonResolved as internalPrepareClampJointToSkeletonResolved } from "../internal/joint-rom/prepareClampJointToSkeletonResolved";
import { prepareClampPose as internalPrepareClampPose } from "../internal/joint-rom/prepareClampPose";
import { prepareValidateJointRom as internalPrepareValidateJointRom } from "../internal/joint-rom/prepareValidateJointRom";
import { restRelativeConstraint as internalRestRelativeConstraint } from "../internal/joint-rom/restRelativeConstraint";
import { prepareResolveAttachment as internalPrepareResolveAttachment } from "../internal/kinematics/attachment/prepareResolveAttachment";
import { prepareSkeletonPoseResolution as internalPrepareSkeletonPoseResolution } from "../internal/kinematics/forward-kinematics/prepareSkeletonPoseResolution";
import { prepareExpression as internalPrepareExpression } from "../internal/rig/prepareExpression";
import { validatePose as internalValidatePose } from "../internal/rig/validatePose";
import { visemeChannels as internalVisemeChannels } from "../internal/rig/visemeChannels";

/** Prepare local rig calculations for independent skinning and motion readers. */
export namespace AutoMovieGeometryRigOperations {
  export const borrowClampJoint = internalBorrowClampJoint;
  export const clampHelperPose = internalClampHelperPose;
  export const clampJointToSkeletonOwnsConstraint = internalClampJointToSkeletonOwnsConstraint;
  export const declareOwnedClamp = internalDeclareOwnedClamp;
  export type IOwnedJointClamp = internalIOwnedJointClamp;
  export const prepareAddJointMotions = internalPrepareAddJointMotions;
  export const prepareClampJointRom = internalPrepareClampJointRom;
  export const prepareClampJointRomValues = internalPrepareClampJointRomValues;
  export const prepareClampJointToSkeleton = internalPrepareClampJointToSkeleton;
  export const prepareClampJointToSkeletonOf = internalPrepareClampJointToSkeletonOf;
  export const prepareClampJointToSkeletonResolved = internalPrepareClampJointToSkeletonResolved;
  export const prepareClampPose = internalPrepareClampPose;
  export const prepareExpression = internalPrepareExpression;
  export const prepareResolveHelperFollow = internalPrepareResolveHelperFollow;
  export const prepareResolveLookAt = internalPrepareResolveLookAt;
  export const validatePose = internalValidatePose;
  export const visemeChannels = internalVisemeChannels;
  export const prepareResolveAttachment = internalPrepareResolveAttachment;
  /** Capture joint conventions and topology once for repeated sparse or complete pose reads. */
  export const prepareSkeletonPoseResolution = internalPrepareSkeletonPoseResolution;
  export const prepareValidateJointRom = internalPrepareValidateJointRom;
  export const restRelativeConstraint = internalRestRelativeConstraint;
}
