import { indexSkeletonTopology as internalIndexSkeletonTopology } from "../internal/kinematics/forward-kinematics/indexSkeletonTopology";
import { indexResolvedBones as internalIndexResolvedBones } from "../internal/kinematics/indexResolvedBones";
import { DEFAULT_JOINT_AXES as internalDEFAULT_JOINT_AXES } from "../internal/kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { validateClinicalJointAxesBasis as internalValidateClinicalJointAxesBasis } from "../internal/kinematics/joint-axes/validateClinicalJointAxesBasis";
import { prepareSwingTwistRay as internalPrepareSwingTwistRay } from "../internal/kinematics/swing-twist/prepareSwingTwistRay";
import { SWING_TWIST_RAYS as internalSWING_TWIST_RAYS } from "../internal/kinematics/swing-twist/SWING_TWIST_RAYS";
import { swingTwistBasisOf as internalSwingTwistBasisOf } from "../internal/kinematics/swing-twist/swingTwistBasisOf";
import { prepareDecomposeJointRotation as internalPrepareDecomposeJointRotation } from "../internal/pose-resolution/prepareDecomposeJointRotation";
import { prepareResolvePose as internalPrepareResolvePose } from "../internal/pose-resolution/prepareResolvePose";

/** Shared kinematics operations. */
export namespace AutoMovieGeometryKinematicsOperations {
  export const DEFAULT_JOINT_AXES = internalDEFAULT_JOINT_AXES;
  export const indexResolvedBones = internalIndexResolvedBones;
  export const prepareSwingTwistRay = internalPrepareSwingTwistRay;
  export const SWING_TWIST_RAYS = internalSWING_TWIST_RAYS;
  export const swingTwistBasisOf = internalSwingTwistBasisOf;
  export const validateClinicalJointAxesBasis = internalValidateClinicalJointAxesBasis;
  export const indexSkeletonTopology = internalIndexSkeletonTopology;
  export const prepareResolvePose = internalPrepareResolvePose;
  export const prepareDecomposeJointRotation = internalPrepareDecomposeJointRotation;
}
