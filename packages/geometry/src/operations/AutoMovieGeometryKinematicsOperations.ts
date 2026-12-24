import type { IArticulatedJoint as internalIArticulatedJoint } from "../internal/articulated-rig/IArticulatedJoint";
import type { IArticulatedRigBinding as internalIArticulatedRigBinding } from "../internal/articulated-rig/IArticulatedRigBinding";
import { couplingOrder as internalCouplingOrder } from "../internal/articulated-rig/couplingOrder";
import { prepareApplyCoupling as internalPrepareApplyCoupling } from "../internal/articulated-rig/prepareApplyCoupling";
import { prepareArticulatedRig as internalPrepareArticulatedRig } from "../internal/articulated-rig/prepareArticulatedRig";
import { prepareArticulatedRigBinding as internalPrepareArticulatedRigBinding } from "../internal/articulated-rig/prepareArticulatedRigBinding";
import { prepareArticulatedRigReader as internalPrepareArticulatedRigReader } from "../internal/articulated-rig/prepareArticulatedRigReader";
import { prepareArticulatedTravelRanges as internalPrepareArticulatedTravelRanges } from "../internal/articulated-rig/prepareArticulatedTravelRanges";
import { prepareInvertCoupling as internalPrepareInvertCoupling } from "../internal/articulated-rig/prepareInvertCoupling";
import type { IPlacedEntity as internalIPlacedEntity } from "../internal/entity-preparation/IPlacedEntity";
import type { IPlacedFrames as internalIPlacedFrames } from "../internal/entity-preparation/IPlacedFrames";
import { couplingOf as internalCouplingOf } from "../internal/entity-preparation/couplingOf";
import { entityFromModel as entityFromModelInternal } from "../internal/entity-preparation/entityFromModel";
import { prepareCompose as internalPrepareCompose } from "../internal/entity-preparation/prepareCompose";
import { prepareEntity as internalPrepareEntity } from "../internal/entity-preparation/prepareEntity";
import { prepareEntityDraw as prepareEntityDrawInternal } from "../internal/entity-preparation/prepareEntityDraw";
import { prepareEntityDrawFromLinks as prepareEntityDrawFromLinksInternal } from "../internal/entity-preparation/prepareEntityDrawFromLinks";
import { preparePlacedEntity as internalPreparePlacedEntity } from "../internal/entity-preparation/preparePlacedEntity";
import { slotOf as internalSlotOf } from "../internal/entity-preparation/slotOf";
import type { IPlacedPart as internalIPlacedPart } from "../internal/entity-reader/IPlacedPart";
import { prepareEntityReader as internalPrepareEntityReader } from "../internal/entity-reader/prepareEntityReader";
import type { DigitTaskDescentTermination as internalDigitTaskDescentTermination } from "../internal/kinematics/digit-fit/DigitTaskDescentTermination";
import type { IDigitTaskDescentMetrics as internalIDigitTaskDescentMetrics } from "../internal/kinematics/digit-fit/IDigitTaskDescentMetrics";
import type { IDigitTaskDescentProps as DigitTaskProps } from "../internal/kinematics/digit-fit/IDigitTaskDescentProps";
import type { IDigitTaskDescentResult as DigitTaskResult } from "../internal/kinematics/digit-fit/IDigitTaskDescentResult";
import type { IManifoldBlock as internalIManifoldBlock } from "../internal/kinematics/digit-fit/IManifoldBlock";
import type { IManifoldCustomBlock as internalIManifoldCustomBlock } from "../internal/kinematics/digit-fit/IManifoldCustomBlock";
import type { IManifoldEuclideanBlock as internalIManifoldEuclideanBlock } from "../internal/kinematics/digit-fit/IManifoldEuclideanBlock";
import type { IManifoldSe3Block as internalIManifoldSe3Block } from "../internal/kinematics/digit-fit/IManifoldSe3Block";
import type { IManifoldSo3Block as internalIManifoldSo3Block } from "../internal/kinematics/digit-fit/IManifoldSo3Block";
import { differenceManifold as internalDifferenceManifold } from "../internal/kinematics/digit-fit/differenceManifold";
import { prepareDescendDigitTasks as descendDigitTasks } from "../internal/kinematics/digit-fit/prepareDescendDigitTasks";
import { prepareFitDigitDescent as fitDigitDescent } from "../internal/kinematics/digit-fit/prepareFitDigitDescent";
import { retractManifold as internalRetractManifold } from "../internal/kinematics/digit-fit/retractManifold";
import type { IDistalEndSwivelReader as internalIDistalEndSwivelReader } from "../internal/kinematics/distal-swivel/IDistalEndSwivelReader";
import type { IDistalEndSwivelReadings as internalIDistalEndSwivelReadings } from "../internal/kinematics/distal-swivel/IDistalEndSwivelReadings";
import type { IDistalEndSwivelReadingsProps as internalIDistalEndSwivelReadingsProps } from "../internal/kinematics/distal-swivel/IDistalEndSwivelReadingsProps";
import type { IDistalTwistSwivelRange as internalIDistalTwistSwivelRange } from "../internal/kinematics/distal-swivel/IDistalTwistSwivelRange";
import type { IHarmonic as internalIHarmonic } from "../internal/kinematics/distal-swivel/IHarmonic";
import { prepareDistalEndSwivelReadings as internalPrepareDistalEndSwivelReadings } from "../internal/kinematics/distal-swivel/prepareDistalEndSwivelReadings";
import { prepareHarmonic as internalPrepareHarmonic } from "../internal/kinematics/distal-swivel/prepareHarmonic";
import type { IPoseCompositionTables as internalIPoseCompositionTables } from "../internal/kinematics/forward-kinematics/IPoseCompositionTables";
import type { IPoseFrameNode as internalIPoseFrameNode } from "../internal/kinematics/forward-kinematics/IPoseFrameNode";
import type { IPoseFrameTables as internalIPoseFrameTables } from "../internal/kinematics/forward-kinematics/IPoseFrameTables";
import type { IPoseFrames as internalIPoseFrames } from "../internal/kinematics/forward-kinematics/IPoseFrames";
import type { IPreparedJointConvention as internalIPreparedJointConvention } from "../internal/kinematics/forward-kinematics/IPreparedJointConvention";
import type { IPreparedRigJoint as internalIPreparedRigJoint } from "../internal/kinematics/forward-kinematics/IPreparedRigJoint";
import { createIdentityArticulations as internalCreateIdentityArticulations } from "../internal/kinematics/forward-kinematics/createIdentityArticulations";
import { createPoseFrames as internalCreatePoseFrames } from "../internal/kinematics/forward-kinematics/createPoseFrames";
import { indexSkeletonTopology as internalIndexSkeletonTopology } from "../internal/kinematics/forward-kinematics/indexSkeletonTopology";
import { prepareAdmitPreparedJointInto as internalPrepareAdmitPreparedJointInto } from "../internal/kinematics/forward-kinematics/prepareAdmitPreparedJointInto";
import { prepareComposePoseFrames as internalPrepareComposePoseFrames } from "../internal/kinematics/forward-kinematics/prepareComposePoseFrames";
import { preparePoseFrameTables as internalPreparePoseFrameTables } from "../internal/kinematics/forward-kinematics/preparePoseFrameTables";
import { preparePoseResolution as internalPreparePoseResolution } from "../internal/kinematics/forward-kinematics/preparePoseResolution";
import type { IHingedArmSwivelPoseResult as internalIHingedArmSwivelPoseResult } from "../internal/kinematics/hinged-swivel/IHingedArmSwivelPoseResult";
import { hingedSwivelReach as internalHingedSwivelReach } from "../internal/kinematics/hinged-swivel/hingedSwivelReach";
import { prepareHingedArmSwivel as internalPrepareHingedArmSwivel } from "../internal/kinematics/hinged-swivel/prepareHingedArmSwivel";
import { prepareReadHingedArmSwivel as internalPrepareReadHingedArmSwivel } from "../internal/kinematics/hinged-swivel/prepareReadHingedArmSwivel";
import { indexResolvedBones as internalIndexResolvedBones } from "../internal/kinematics/indexResolvedBones";
import type { IArticulatedJacobianConfig as internalIArticulatedJacobianConfig } from "../internal/kinematics/jacobian/IArticulatedJacobianConfig";
import type { IArticulatedJacobianEvaluation as internalIArticulatedJacobianEvaluation } from "../internal/kinematics/jacobian/IArticulatedJacobianEvaluation";
import type { IArticulatedJacobianMassSegment as internalIArticulatedJacobianMassSegment } from "../internal/kinematics/jacobian/IArticulatedJacobianMassSegment";
import type { IArticulatedJacobianPoseInput as internalIArticulatedJacobianPoseInput } from "../internal/kinematics/jacobian/IArticulatedJacobianPoseInput";
import type { IArticulatedJacobianReader as internalIArticulatedJacobianReader } from "../internal/kinematics/jacobian/IArticulatedJacobianReader";
import type { IArticulatedJacobianScrew as internalIArticulatedJacobianScrew } from "../internal/kinematics/jacobian/IArticulatedJacobianScrew";
import type { IArticulatedJacobianVariable as internalIArticulatedJacobianVariable } from "../internal/kinematics/jacobian/IArticulatedJacobianVariable";
import { prepareArticulatedJacobian as internalPrepareArticulatedJacobian } from "../internal/kinematics/jacobian/prepareArticulatedJacobian";
import { CLINICAL_AXES as internalCLINICAL_AXES } from "../internal/kinematics/joint-axes/CLINICAL_AXES";
import { DEFAULT_JOINT_AXES as internalDEFAULT_JOINT_AXES } from "../internal/kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { HUMANOID_JOINT_AXES as internalHUMANOID_JOINT_AXES } from "../internal/kinematics/joint-axes/HUMANOID_JOINT_AXES";
import { NO_JOINT_AXES as internalNO_JOINT_AXES } from "../internal/kinematics/joint-axes/NO_JOINT_AXES";
import { normalizeClinicalJointAxes as internalNormalizeClinicalJointAxes } from "../internal/kinematics/joint-axes/normalizeClinicalJointAxes";
import { refusedOnUse as internalRefusedOnUse } from "../internal/kinematics/joint-axes/refusedOnUse";
import { skeletonJointAxes as internalSkeletonJointAxes } from "../internal/kinematics/joint-axes/skeletonJointAxes";
import { validateClinicalJointAxesBasis as internalValidateClinicalJointAxesBasis } from "../internal/kinematics/joint-axes/validateClinicalJointAxesBasis";
import type { IJointComposer as internalIJointComposer } from "../internal/kinematics/joint-rotation/IJointComposer";
import { prepareDecomposeJointRotationOnBasis as internalPrepareDecomposeJointRotationOnBasis } from "../internal/kinematics/joint-rotation/prepareDecomposeJointRotationOnBasis";
import type { IPlaybackJointManifold as internalIPlaybackJointManifold } from "../internal/kinematics/playback/IPlaybackJointManifold";
import type { IPlaybackJointSpec as internalIPlaybackJointSpec } from "../internal/kinematics/playback/IPlaybackJointSpec";
import type { ISkeletonTrackPlayback as internalISkeletonTrackPlayback } from "../internal/kinematics/playback/ISkeletonTrackPlayback";
import { canonicalHumanoidPlaybackJoint as internalCanonicalHumanoidPlaybackJoint } from "../internal/humanoid-rom/canonicalHumanoidPlaybackJoint";
import { prepareSkeletonTrackPlayback as internalPrepareSkeletonTrackPlayback } from "../internal/kinematics/playback/prepareSkeletonTrackPlayback";
import { resolvePlaybackJointManifold as internalResolvePlaybackJointManifold } from "../internal/kinematics/playback/resolvePlaybackJointManifold";
import type { IShellKeyframeStripOptions as internalIShellKeyframeStripOptions } from "../internal/kinematics/shell-metric/IShellKeyframeStripOptions";
import type { IShellKeyframeStripResult as internalIShellKeyframeStripResult } from "../internal/kinematics/shell-metric/IShellKeyframeStripResult";
import type { IShellPointBound as internalIShellPointBound } from "../internal/kinematics/shell-metric/IShellPointBound";
import { measureRigidTransformShellError as internalMeasureRigidTransformShellError } from "../internal/kinematics/shell-metric/measureRigidTransformShellError";
import { measureShellPointError as internalMeasureShellPointError } from "../internal/kinematics/shell-metric/measureShellPointError";
import { stripKeyframesByShellError as internalStripKeyframesByShellError } from "../internal/kinematics/shell-metric/stripKeyframesByShellError";
import { HUMANOID_SURFACE_REGION_LIST as internalHUMANOID_SURFACE_REGION_LIST } from "../internal/kinematics/surface-regions/HUMANOID_SURFACE_REGION_LIST";
import { HUMANOID_SURFACE_REGION_TABLE as internalHUMANOID_SURFACE_REGION_TABLE } from "../internal/kinematics/surface-regions/HUMANOID_SURFACE_REGION_TABLE";
import type { IHumanoidSurfaceRegion as internalIHumanoidSurfaceRegion } from "../internal/kinematics/surface-regions/IHumanoidSurfaceRegion";
import { prepareSwingTwistRegion as internalPrepareSwingTwistRegion } from "../internal/kinematics/swing-twist-region/prepareSwingTwistRegion";
import { prepareProjectSwingTwist as internalPrepareProjectSwingTwist } from "../internal/kinematics/swing-twist/prepareProjectSwingTwist";
import { prepareReadSwingTwist as internalPrepareReadSwingTwist } from "../internal/kinematics/swing-twist/prepareReadSwingTwist";
import { prepareSwingTwistOvershoot as internalPrepareSwingTwistOvershoot } from "../internal/kinematics/swing-twist/prepareSwingTwistOvershoot";
import { prepareSwingTwistRadius as internalPrepareSwingTwistRadius } from "../internal/kinematics/swing-twist/prepareSwingTwistRadius";
import { prepareSwingTwistRange as internalPrepareSwingTwistRange } from "../internal/kinematics/swing-twist/prepareSwingTwistRange";
import { prepareSwingTwistRay as internalPrepareSwingTwistRay } from "../internal/kinematics/swing-twist/prepareSwingTwistRay";
import { SWING_TWIST_RAYS as internalSWING_TWIST_RAYS } from "../internal/kinematics/swing-twist/SWING_TWIST_RAYS";
import { swingTwistBasisOf as internalSwingTwistBasisOf } from "../internal/kinematics/swing-twist/swingTwistBasisOf";
import { swingTwistRangeFromAxes as internalSwingTwistRangeFromAxes } from "../internal/kinematics/swing-twist/swingTwistRangeFromAxes";
import { swingTwistRangeOf as internalSwingTwistRangeOf } from "../internal/kinematics/swing-twist/swingTwistRangeOf";
import type { ISwivelJointRead as internalISwivelJointRead } from "../internal/kinematics/swivel-readings/ISwivelJointRead";
import type { ISwivelReadingCone as internalISwivelReadingCone } from "../internal/kinematics/swivel-readings/ISwivelReadingCone";
import type { SwivelReadInput as internalSwivelReadInput } from "../internal/kinematics/swivel-readings/SwivelReadInput";
import type { SwivelReadingAxis as internalSwivelReadingAxis } from "../internal/kinematics/swivel-readings/SwivelReadingAxis";
import { prepareSwivelConeExceeded as internalPrepareSwivelConeExceeded } from "../internal/kinematics/swivel-readings/prepareSwivelConeExceeded";
import { prepareSwivelConeWithin as internalPrepareSwivelConeWithin } from "../internal/kinematics/swivel-readings/prepareSwivelConeWithin";
import { prepareSwivelJointReading as internalPrepareSwivelJointReading } from "../internal/kinematics/swivel-readings/prepareSwivelJointReading";
import { prepareSwivelReadingBounds as internalPrepareSwivelReadingBounds } from "../internal/kinematics/swivel-readings/prepareSwivelReadingBounds";
import { prepareSwivelReadingCone as internalPrepareSwivelReadingCone } from "../internal/kinematics/swivel-readings/prepareSwivelReadingCone";
import { swivelReadingInterval as internalSwivelReadingInterval } from "../internal/kinematics/swivel-readings/swivelReadingInterval";
import { swivelReadingRig as internalSwivelReadingRig } from "../internal/kinematics/swivel-readings/swivelReadingRig";
import { prepareDecomposeJointRotation as internalPrepareDecomposeJointRotation } from "../internal/pose-resolution/prepareDecomposeJointRotation";
import { prepareResolvePose as internalPrepareResolvePose } from "../internal/pose-resolution/prepareResolvePose";
import { ZERO as internalZERO } from "../internal/vectors/vector3/ZERO";

/** Shared kinematics operations. */
export namespace AutoMovieGeometryKinematicsOperations {
  export const prepareEntityReader = internalPrepareEntityReader;
  export const prepareArticulatedTravelRanges = internalPrepareArticulatedTravelRanges;
  export const prepareArticulatedRig = internalPrepareArticulatedRig;
  export const entityFromModel = entityFromModelInternal;
  export const prepareEntityDrawFromLinks = prepareEntityDrawFromLinksInternal;
  export const prepareEntityDraw = prepareEntityDrawInternal;
  export type DigitTaskDescentTermination = internalDigitTaskDescentTermination;
  export type IDigitTaskDescentMetrics = internalIDigitTaskDescentMetrics;
  export type IDigitTaskDescentProps = DigitTaskProps;
  export type IDigitTaskDescentResult = DigitTaskResult;
  export type IManifoldBlock = internalIManifoldBlock;
  export type IManifoldCustomBlock = internalIManifoldCustomBlock;
  export type IManifoldEuclideanBlock = internalIManifoldEuclideanBlock;
  export type IManifoldSe3Block = internalIManifoldSe3Block;
  export type IManifoldSo3Block = internalIManifoldSo3Block;
  /**
   * Apply Ceres-style manifold retraction `Plus(x, delta)` across configured
   * Euclidean, `SO(3)`, `SE(3)`, or custom manifold blocks.
   *
   * Source: `ceres-solver/ceres-solver@70d6efc7c7` (BSD-3-Clause),
   * `include/ceres/manifold.h:126-180`.
   */
  export const retractManifold = internalRetractManifold;
  /**
   * Apply Ceres-style inverse manifold retraction `Minus(y, x)` across
   * configured Euclidean, `SO(3)`, `SE(3)`, or custom manifold blocks.
   *
   * Source: `ceres-solver/ceres-solver@70d6efc7c7` (BSD-3-Clause),
   * `include/ceres/manifold.h:126-200`.
   */
  export const differenceManifold = internalDifferenceManifold;

  export type IShellPointBound = internalIShellPointBound;
  export type IShellKeyframeStripOptions = internalIShellKeyframeStripOptions;
  export type IShellKeyframeStripResult = internalIShellKeyframeStripResult;
  /**
   * Exact maximum Euclidean displacement (metres) between two rigid transforms
   * on an object-space sphere of radius `shellRadius`.
   *
   * Source: `nfrechette/acl@8cd67970a1` (MIT),
   * `includes/acl/compression/transform_metrics.h:162-212`.
   */
  export const measureRigidTransformShellError = internalMeasureRigidTransformShellError;
  /**
   * Worst-case object-space shell-point displacement (metres) across a pose of
   * world rigid transforms and per-bone shell radii.
   *
   * Source: `nfrechette/acl@8cd67970a1` (MIT),
   * `includes/acl/compression/transform_metrics.h:40-212`.
   */
  export const measureShellPointError = internalMeasureShellPointError;
  /**
   * Certified ascending-error keyframe stripper guaranteeing worst-case
   * object-space shell displacement `<= toleranceMetres` across every sample.
   *
   * Source: `nfrechette/acl@8cd67970a1` (MIT),
   * `includes/acl/compression/impl/keyframe_stripping.h:40-130`.
   */
  export const stripKeyframesByShellError = internalStripKeyframesByShellError;

  /** Bind the projection and optional difference width for repeated task-priority fits.
   * Each solve returns its projected coordinates, primary/secondary/inequality
   * residuals, terminal Jacobian, typed termination reason and telemetry.
   */
  export const prepareDescendDigitTasks = descendDigitTasks;

  /** Bind fixed tasks and return only the projected coordinates for each start. */
  export const prepareFitDigitDescent = fitDigitDescent;

  export type IArticulatedJacobianConfig = internalIArticulatedJacobianConfig;
  export type IArticulatedJacobianEvaluation = internalIArticulatedJacobianEvaluation;
  export type IArticulatedJacobianMassSegment = internalIArticulatedJacobianMassSegment;
  export type IArticulatedJacobianPoseInput = internalIArticulatedJacobianPoseInput;
  export type IArticulatedJacobianReader = internalIArticulatedJacobianReader;
  export type IArticulatedJacobianScrew = internalIArticulatedJacobianScrew;
  export type IArticulatedJacobianVariable = internalIArticulatedJacobianVariable;

  /** Prepare an analytic articulated Jacobian reader over one FK pass. */
  export const prepareArticulatedJacobian = internalPrepareArticulatedJacobian;

  export const CLINICAL_AXES = internalCLINICAL_AXES;
  export const DEFAULT_JOINT_AXES = internalDEFAULT_JOINT_AXES;
  export const hingedSwivelReach = internalHingedSwivelReach;
  export const HUMANOID_JOINT_AXES = internalHUMANOID_JOINT_AXES;
  export const HUMANOID_SURFACE_REGION_LIST = internalHUMANOID_SURFACE_REGION_LIST;
  export const HUMANOID_SURFACE_REGION_TABLE = internalHUMANOID_SURFACE_REGION_TABLE;
  export type IDistalEndSwivelReader = internalIDistalEndSwivelReader;
  export type IDistalEndSwivelReadings = internalIDistalEndSwivelReadings;
  export type IDistalEndSwivelReadingsProps = internalIDistalEndSwivelReadingsProps;
  export type IDistalTwistSwivelRange = internalIDistalTwistSwivelRange;
  export type IHarmonic = internalIHarmonic;
  export type IHingedArmSwivelPoseResult = internalIHingedArmSwivelPoseResult;
  export type IHumanoidSurfaceRegion = internalIHumanoidSurfaceRegion;
  export type IJointComposer = internalIJointComposer;
  export const indexResolvedBones = internalIndexResolvedBones;
  export type IPreparedJointConvention = internalIPreparedJointConvention;
  export type ISwivelJointRead = internalISwivelJointRead;
  export type ISwivelReadingCone = internalISwivelReadingCone;
  export const NO_JOINT_AXES = internalNO_JOINT_AXES;
  export const normalizeClinicalJointAxes = internalNormalizeClinicalJointAxes;
  export const prepareAdmitPreparedJointInto = internalPrepareAdmitPreparedJointInto;
  export const prepareDecomposeJointRotationOnBasis = internalPrepareDecomposeJointRotationOnBasis;
  export const prepareDistalEndSwivelReadings = internalPrepareDistalEndSwivelReadings;
  export const prepareHarmonic = internalPrepareHarmonic;
  export const prepareHingedArmSwivel = internalPrepareHingedArmSwivel;
  export const prepareProjectSwingTwist = internalPrepareProjectSwingTwist;
  export const prepareReadHingedArmSwivel = internalPrepareReadHingedArmSwivel;
  export const prepareReadSwingTwist = internalPrepareReadSwingTwist;
  export const prepareSwingTwistOvershoot = internalPrepareSwingTwistOvershoot;
  export const prepareSwingTwistRadius = internalPrepareSwingTwistRadius;
  export const prepareSwingTwistRange = internalPrepareSwingTwistRange;
  export const prepareSwingTwistRay = internalPrepareSwingTwistRay;
  export const prepareSwingTwistRegion = internalPrepareSwingTwistRegion;
  export const prepareSwivelConeExceeded = internalPrepareSwivelConeExceeded;
  export const prepareSwivelConeWithin = internalPrepareSwivelConeWithin;
  export const prepareSwivelJointReading = internalPrepareSwivelJointReading;
  export const prepareSwivelReadingBounds = internalPrepareSwivelReadingBounds;
  export const prepareSwivelReadingCone = internalPrepareSwivelReadingCone;
  export const skeletonJointAxes = internalSkeletonJointAxes;
  export const SWING_TWIST_RAYS = internalSWING_TWIST_RAYS;
  export const swingTwistBasisOf = internalSwingTwistBasisOf;
  export const swingTwistRangeFromAxes = internalSwingTwistRangeFromAxes;
  export const swingTwistRangeOf = internalSwingTwistRangeOf;
  export type SwivelReadingAxis = internalSwivelReadingAxis;
  export const swivelReadingInterval = internalSwivelReadingInterval;
  export const swivelReadingRig = internalSwivelReadingRig;
  export type SwivelReadInput = internalSwivelReadInput;
  export const validateClinicalJointAxesBasis = internalValidateClinicalJointAxesBasis;
  export const indexSkeletonTopology = internalIndexSkeletonTopology;
  export type IPoseFrameNode = internalIPoseFrameNode;
  export const createPoseFrames = internalCreatePoseFrames;
  export const createIdentityArticulations = internalCreateIdentityArticulations;
  export const refusedOnUse = internalRefusedOnUse;
  export const prepareComposePoseFrames = internalPrepareComposePoseFrames;
  export const preparePoseFrameTables = internalPreparePoseFrameTables;
  export const ZERO = internalZERO;
  export type IPreparedRigJoint = internalIPreparedRigJoint;
  export const preparePoseResolution = internalPreparePoseResolution;
  export type IPoseFrames = internalIPoseFrames;
  export const prepareResolvePose = internalPrepareResolvePose;
  export type IPoseFrameTables = internalIPoseFrameTables;
  export type IPoseCompositionTables = internalIPoseCompositionTables;
  export type IPlacedFrames<Link extends string> = internalIPlacedFrames<Link>;
  export const couplingOrder = internalCouplingOrder;
  export const prepareApplyCoupling = internalPrepareApplyCoupling;
  export const prepareCompose = internalPrepareCompose;
  export const prepareEntity = internalPrepareEntity;
  export const preparePlacedEntity = internalPreparePlacedEntity;
  export const prepareArticulatedRigReader = internalPrepareArticulatedRigReader;
  export const prepareArticulatedRigBinding = internalPrepareArticulatedRigBinding;
  export const prepareDecomposeJointRotation = internalPrepareDecomposeJointRotation;
  export const prepareInvertCoupling = internalPrepareInvertCoupling;
  export type IArticulatedJoint = internalIArticulatedJoint;
  export type IArticulatedRigBinding<Link extends string> = internalIArticulatedRigBinding<Link>;
  export type IPlacedPart<Link extends string> = internalIPlacedPart<Link>;
  export type IPlacedEntity<Link extends string, Site extends string> = internalIPlacedEntity<Link, Site>;
  export const slotOf = internalSlotOf;
  export const couplingOf = internalCouplingOf;
  export type IPlaybackJointSpec = internalIPlaybackJointSpec;
  export type IPlaybackJointManifold = internalIPlaybackJointManifold;
  export type ISkeletonTrackPlayback = internalISkeletonTrackPlayback;
  export const resolvePlaybackJointManifold = internalResolvePlaybackJointManifold;
  export const canonicalHumanoidPlaybackJoint = internalCanonicalHumanoidPlaybackJoint;
  export const prepareSkeletonTrackPlayback = internalPrepareSkeletonTrackPlayback;
}
