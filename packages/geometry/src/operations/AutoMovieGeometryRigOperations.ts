import { kinematicsPrepareFitChainToTarget } from "../internal/motion-kinematics/kinematicsPrepareFitChainToTarget";
import { borrowClampJoint as internalBorrowClampJoint } from "../internal/joint-rom/borrowClampJoint";
import { clampHelperPose as internalClampHelperPose } from "../internal/helper-joints/clampHelperPose";
import { clampJointToSkeletonOwnsConstraint as internalClampJointToSkeletonOwnsConstraint } from "../internal/joint-rom/clampJointToSkeletonOwnsConstraint";
import { declareOwnedClamp as internalDeclareOwnedClamp } from "../internal/joint-rom/declareOwnedClamp";
import type { IClamp as internalIClamp } from "../internal/joint-rom/IClamp";
import type { IOwnedJointClamp as internalIOwnedJointClamp } from "../internal/joint-rom/IOwnedJointClamp";
import { prepareAddJointMotions as internalPrepareAddJointMotions } from "../internal/joint-motions/prepareAddJointMotions";
import { prepareClampJointRom as internalPrepareClampJointRom } from "../internal/joint-rom/prepareClampJointRom";
import { prepareClampJointRomValues as internalPrepareClampJointRomValues } from "../internal/joint-rom/prepareClampJointRomValues";
import { prepareClampJointToSkeleton as internalPrepareClampJointToSkeleton } from "../internal/joint-rom/prepareClampJointToSkeleton";
import { prepareClampJointToSkeletonOf as internalPrepareClampJointToSkeletonOf } from "../internal/joint-rom/prepareClampJointToSkeletonOf";
import { prepareClampJointToSkeletonResolved as internalPrepareClampJointToSkeletonResolved } from "../internal/joint-rom/prepareClampJointToSkeletonResolved";
import { prepareClampPose as internalPrepareClampPose } from "../internal/joint-rom/prepareClampPose";
import { prepareConstraintClamp as internalPrepareConstraintClamp } from "../internal/joint-rom/prepareConstraintClamp";
import { prepareExpression as internalPrepareExpression } from "../internal/rig/prepareExpression";
import { prepareResolveHelperFollow as internalPrepareResolveHelperFollow } from "../internal/helper-joints/prepareResolveHelperFollow";
import { prepareResolveLookAt as internalPrepareResolveLookAt } from "../internal/gaze-aim/prepareResolveLookAt";
import { prepareSwingConeBlend as internalPrepareSwingConeBlend } from "../internal/joint-rom/prepareSwingConeBlend";
import { validatePose as internalValidatePose } from "../internal/rig/validatePose";
import { visemeChannels as internalVisemeChannels } from "../internal/rig/visemeChannels";

/** Prepare local rig calculations for independent skinning and motion readers. */
export namespace AutoMovieGeometryRigOperations {
  export const borrowClampJoint = internalBorrowClampJoint;
  export const clampHelperPose = internalClampHelperPose;
  export const clampJointToSkeletonOwnsConstraint = internalClampJointToSkeletonOwnsConstraint;
  export const declareOwnedClamp = internalDeclareOwnedClamp;
  export type IClamp = internalIClamp;
  export type IOwnedJointClamp = internalIOwnedJointClamp;
  export const prepareAddJointMotions = internalPrepareAddJointMotions;
  export const prepareClampJointRom = internalPrepareClampJointRom;
  export const prepareClampJointRomValues = internalPrepareClampJointRomValues;
  export const prepareClampJointToSkeleton = internalPrepareClampJointToSkeleton;
  export const prepareClampJointToSkeletonOf = internalPrepareClampJointToSkeletonOf;
  export const prepareClampJointToSkeletonResolved = internalPrepareClampJointToSkeletonResolved;
  export const prepareClampPose = internalPrepareClampPose;
  export const prepareConstraintClamp = internalPrepareConstraintClamp;
  export const prepareExpression = internalPrepareExpression;
  /**
   * Bind a fixed rig and source pose for independent model-space targets in metres.
   * The closest candidate can miss or stay at the source pose. Measure the
   * resulting effector before accepting contact.
   */
  export const prepareFitChainToTarget = kinematicsPrepareFitChainToTarget;
  export const prepareResolveHelperFollow = internalPrepareResolveHelperFollow;
  export const prepareResolveLookAt = internalPrepareResolveLookAt;
  export const prepareSwingConeBlend = internalPrepareSwingConeBlend;
  export const validatePose = internalValidatePose;
  export const visemeChannels = internalVisemeChannels;
}
