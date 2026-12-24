import type {
  AutoMovieHumanoidBone,
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMoviePrepareChainConstants,
  IAutoMoviePrepareChainRigConstants,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSolvePreparedChainPlantProps,
  IAutoMovieSolvedChainPlant,
  IAutoMovieVector3,
} from "@automovie/interface";

import { plantingPrepareChainConstants } from "../../internal/motion-planting/plantingPrepareChainConstants";
import { plantingPrepareChainPlant } from "../../internal/motion-planting/plantingPrepareChainPlant";
import { plantingPrepareChainRigConstants } from "../../internal/motion-planting/plantingPrepareChainRigConstants";
import { plantingPreparePlaceChainPlant } from "../../internal/motion-planting/plantingPreparePlaceChainPlant";
import { plantingPrepareResolvePreparedChainEffector } from "../../internal/motion-planting/plantingPrepareResolvePreparedChainEffector";
import { plantingPrepareSolvePreparedChainPlant } from "../../internal/motion-planting/plantingPrepareSolvePreparedChainPlant";
import { AutoMovieGeometryKinematicsChains } from "./AutoMovieGeometryKinematicsChains";
import type { AutoMovieGeometryMotionKinematics } from "./AutoMovieGeometryMotionKinematics";

/** Prepare the frames and joint readings of a two-bone chain in model space. */
export namespace AutoMovieGeometryChainPlant {
  /** Constants prepared once for a rig and reused under any parent pose. */
  export type IChainConstants = IAutoMoviePrepareChainConstants.IConstants;

  /**
   * Prepare a rig's two-bone chain, read under a pose: the pose-dependent frames
   * of a reachable chain, or null.
   */
  export function prepareChainPlant(
    props: Pick<
      IAutoMovieFitChainToTargetProps,
      "skeleton" | "chain" | "topology" | "jointAxes" | "restFrames"
    >,
    poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
  ): (pose: IAutoMoviePose) => IAutoMoviePreparedChainPlant | null {
    return plantingPrepareChainPlant(props, poseResolution);
  }

  /**
   * What a parent-child two-bone chain's articulation-free frames depend on in
   * the rig alone, read once for a rig and placed under any pose by
   * `preparePlaceChainPlant`.
   *
   * `prepareChainPlant` recovers the same values from forward kinematics of the
   * pose with the chain's two joints left out: with no articulation, the mid bone
   * stands at its rest translation and rotation in the root bone's frame and the
   * end bone at its own in the mid bone's, whatever the pose above the chain.
   * Only the chain root's parent frame comes from the pose.
   *
   * The record also carries the fit's rig-only readers
   * (`prepareChainRigConstants`), built here over the same skeleton, axes and
   * rest frames, so that a chain placed from the record brings them to its fit
   * instead of the fit building them again.
   * @param props The rig, the chain and the clinical axes and rest frames the fit
   * reads.
   * @returns The constants; null when a bone is missing or the chain is not
   * parent to child twice (a chain with a fixed bone between two of its own
   * keeps `prepareChainPlant`).
   */
  export function prepareChainConstants(
    props: IPrepareChainConstantsProps,
  ): IChainConstants | null {
    return plantingPrepareChainConstants(props);
  }

  /** Pose-independent records required to prepare a chain rig. */
  export type IChainRigConstantsFixed =
    IAutoMoviePrepareChainRigConstants.IFixed;

  /** Fit readers prepared once for the chain's unchanged rig. */
  export type IChainRigConstants = IAutoMoviePrepareChainRigConstants.IRig;

  /**
   * The part of a chain fit's rig that the rig alone fixes: what
   * `prepareChainFitRig` reads of the skeleton, the merged clinical axes, the
   * rest frames and the chain's pose-independent records, and nothing of a source
   * pose, a goal or a target.
   *
   * A fit of one request builds it for itself. A chain's rig constants
   * (`prepareChainConstants`) are built with one, for the clinical tables given
   * there, and a chain placed from those constants (`preparePlaceChainPlant`) carries it
   * to its fit, which must pass those same tables.
   *
   * Every member of the chain's three joints is prepared here; a bone outside the
   * chain is computed directly where it is asked for.
   * @param props The rig, the chain and the merged clinical tables, unchanged for
   * the record's life.
   * @param fixed The chain's pose-independent records: its two joints' domains
   * and its fixed lower-to-effector rotation. Null for a chain that could not
   * be prepared, whose domains and effector rest are then read from the
   * skeleton as `prepareChainFitRig` read them.
   * @returns The rig-only members and the fixed hinge span.
   */
  export function prepareChainRigConstants(
    props: Pick<
      IAutoMovieFitChainToTargetProps,
      "skeleton" | "chain" | "jointAxes" | "restFrames"
    >,
    fixed: IChainRigConstantsFixed | null,
  ): IChainRigConstants {
    return plantingPrepareChainRigConstants(props, fixed);
  }

  /**
   * Prepare a chain from the rig's constants (`prepareChainConstants`), which
   * reads its articulation-free frames under a pose from the world frame of the
   * chain root's parent in that pose: what `prepareChainPlant` reads by forward kinematics of the whole
   * pose with the chain's two joints left out, composed here from the one frame
   * that depends on the pose. The placed chain carries the constants' rig-only
   * fit readers (`IPreparedChainPlant.rig`).
   * @param constants The chain's rig constants.
   * @returns From the world frame of the chain root's parent in the pose (the
   * pose's root transform for a chain hung from the root), model metres, the
   * prepared chain, as `prepareChainPlant` reads it.
   */
  export function preparePlaceChainPlant(
    constants: IChainConstants,
  ): (parent: IPlaceChainPlantParent) => IAutoMoviePreparedChainPlant {
    return plantingPreparePlaceChainPlant(constants);
  }

  /**
   * Prepare a two-bone chain's clinical reading, which solves one prepared target
   * for a bend normal. Return null when analytic articulation is unavailable; otherwise decompose
   * upper and lower rotations through the same prepared clinical domains used by
   * residual FK. An optional rig context must belong to these exact unchanged
   * axes, rest frames, skeleton and source preparation; it shares basis
   * admission, not a solve. The target must be the actual
   * `prepareTwoBoneChainArticulation` source's target reader for these exact
   * unchanged resolved frames and point, null where it has none; it shares
   * completed geometric preparation, never a candidate articulation.
   */
  export function prepareSolvePreparedChainPlant(
    props: Pick<
      IAutoMovieSolvePreparedChainPlantProps,
      "prepared" | "jointAxes" | "restFrames"
    >,
    rig?: AutoMovieGeometryMotionKinematics.IHingedChainFitRig,
  ): (
    target: AutoMovieGeometryKinematicsChains.ITwoBonePreparedTarget | null,
    bendNormal?: IAutoMovieVector3,
  ) => IAutoMovieSolvedChainPlant | null {
    return plantingPrepareSolvePreparedChainPlant(props, rig);
  }

  /**
   * Prepare a chain's effector, read from the mid frame its candidate joints give
   * (`prepareResolvePreparedChainLower`).
   */
  export function prepareResolvePreparedChainEffector(
    prepared: Pick<IAutoMoviePreparedChainPlant, "effectorOffset">,
  ): (lower: IAutoMovieChainBone) => IAutoMovieVector3 {
    return plantingPrepareResolvePreparedChainEffector(prepared);
  }

  /** The `props` argument of `prepareChainConstants`. */
  export interface IPrepareChainConstantsProps {
    /** Rig whose ROM and rest transforms constrain the solve. */
    skeleton: IAutoMovieSkeleton;

    /** Ordered root, mid, and end-effector bones of one descendant chain. */
    chain: IAutoMoviePlantChain;

    /**
     * Optional clinical axes used consistently by IK, ROM, and FK, under any
     * axes the skeleton's bones declare.
     */
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;

    /** Optional clinical rest frames used consistently by IK, ROM, and FK. */
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
  }

  /**
   * The `parent` of a prepared `preparePlaceChainPlant`: the world frame of the chain
   * root's parent in the pose, or the pose's root transform for a chain hung
   * from the root.
   */
  export interface IPlaceChainPlantParent {
    /** Parent position, model metres. */
    worldPosition: IAutoMovieVector3;

    /** Parent rotation in the model frame. */
    worldRotation: IAutoMovieQuaternion;
  }
}
