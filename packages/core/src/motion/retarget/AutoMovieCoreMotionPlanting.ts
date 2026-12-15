import {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
  type IAutoMovieChainBone,
  type IAutoMovieContactMask,
  type IAutoMovieFitChainToTargetProps,
  type IAutoMovieFootPlant,
  type IAutoMovieJointAxes,
  type IAutoMovieKeyframe,
  type IAutoMovieMotion,
  type IAutoMoviePinStanceTargets,
  type IAutoMoviePlantChain,
  type IAutoMoviePlantStanceFeet,
  type IAutoMoviePlantedFeet,
  type IAutoMoviePose,
  type IAutoMoviePrepareChainConstants,
  type IAutoMoviePrepareChainRigConstants,
  type IAutoMoviePreparedChainPlant,
  type IAutoMovieQuaternion,
  type IAutoMovieRekeyPlantedFeet,
  type IAutoMovieRestFrame,
  type IAutoMovieSkeleton,
  type IAutoMovieSkeletonPoseResolution,
  type IAutoMovieSolvePreparedChainPlantProps,
  type IAutoMovieSolvedChainPlant,
} from "@automovie/interface";

import { plantingAssemblePlantedFeet } from "../../internal/motion-planting/plantingAssemblePlantedFeet";
import { plantingPrepareChainConstants } from "../../internal/motion-planting/plantingPrepareChainConstants";
import { plantingPrepareChainPlant } from "../../internal/motion-planting/plantingPrepareChainPlant";
import { plantingPrepareChainRigConstants } from "../../internal/motion-planting/plantingPrepareChainRigConstants";
import { plantingPrepareContactMask } from "../../internal/motion-planting/plantingPrepareContactMask";
import { plantingPreparePinStanceTargets } from "../../internal/motion-planting/plantingPreparePinStanceTargets";
import { plantingPreparePlaceChainPlant } from "../../internal/motion-planting/plantingPreparePlaceChainPlant";
import { plantingPreparePlantStanceFeet } from "../../internal/motion-planting/plantingPreparePlantStanceFeet";
import { plantingPrepareRekeyPlantedFeet } from "../../internal/motion-planting/plantingPrepareRekeyPlantedFeet";
import { plantingPrepareResolvePreparedChainEffector } from "../../internal/motion-planting/plantingPrepareResolvePreparedChainEffector";
import { plantingPrepareSolvePreparedChainPlant } from "../../internal/motion-planting/plantingPrepareSolvePreparedChainPlant";
import { AutoMovieCoreKinematicsChains } from "../../kinematics/forward/AutoMovieCoreKinematicsChains";
import type { AutoMovieCoreMotionKinematics } from "../evaluation/AutoMovieCoreMotionKinematics";

/** Public operations for detecting and correcting planted-foot contacts. */
export namespace AutoMovieCoreMotionPlanting {
  /** Assemble corrected keyframes and stance metadata around the source clip. */
  export function assemblePlantedFeet(
    motion: IAutoMovieMotion,
    keyframes: IAutoMovieKeyframe[],
    plants: IAutoMovieFootPlant[],
  ): IAutoMoviePlantedFeet {
    return plantingAssemblePlantedFeet(motion, keyframes, plants);
  }

  /**
   * Prepare an effector's contact, which classifies each resolved sample as
   * stance when its model-frame Y is at or below sampled ground plus nonnegative
   * tolerance. Missing effectors are false; callback exceptions propagate.
   */
  export function prepareContactMask(
    props: Omit<IAutoMovieContactMask.IProps, "resolved">,
  ): (resolved: IAutoMovieContactMask.IProps["resolved"]) => boolean[] {
    return plantingPrepareContactMask(props);
  }

  /**
   * Prepare legs on a clock and a ground, which group each leg's stance into inclusive runs and assign one fixed model-frame
   * contact per run. On a timed support change, the prior target survives while
   * it remains supported at the same height. A run beginning at frame zero
   * resumes an authoritative opening target; otherwise its first foot supplies XZ
   * and sampled ground supplies Y. Parallel times/FK arrays are caller-admitted.
   *
   * A run entered from a swing sample records the foot's touchdown velocity: its
   * displacement from that sample to the run's first, over the step between
   * them. The record reuses the samples that detected the stance, so a footstep
   * is heard where and as fast as the planting saw it land.
   */
  export function preparePinStanceTargets(
    props: Omit<
      IAutoMoviePinStanceTargets.IProps,
      "resolved" | "openingTargets"
    >,
  ): PinStance {
    return plantingPreparePinStanceTargets(props);
  }

  /** The plants and targets of prepared legs, from their resolved samples. */
  export type PinStance = (
    resolved: IAutoMoviePinStanceTargets.IProps["resolved"],
    openingTargets?: IAutoMoviePinStanceTargets.IProps["openingTargets"],
  ) => IAutoMoviePinStanceTargets.IResult;

  /**
   * The planting props with an optional prepared rig.
   */
  export interface IPlantStanceFeetProps
    extends IAutoMoviePlantStanceFeet.IProps {
    /**
     * Explicit immutable snapshot of this exact rig and clinical tables; omitted
     * keeps full raw FK admission.
     */
    poseResolution?: IAutoMovieSkeletonPoseResolution.IRig;
  }

  /**
   * Prepare a rig's planting on its ground, which samples an admitted motion on a
   * fixed clock plus any authored support boundaries. Detect finite model-frame stance contacts, pin each run and fit targeted leg
   * chains under the same clinical mappings and rig ROM. Unreachable or
   * constrained pins retain the best allowed pose and may leave residual contact
   * error. Opening plants resume authoritative targets during opening stance.
   */
  export function preparePlantStanceFeet(
    props: Omit<IPlantStanceFeetProps, "motion" | "openingPlants">,
  ): (
    motion: IAutoMovieMotion,
    openingPlants?: IPlantStanceFeetProps["openingPlants"],
  ) => IAutoMoviePlantedFeet {
    return plantingPreparePlantStanceFeet(props);
  }

  /**
   * The re-keying props with the optional shared FK reader and prepared rig.
   */
  export interface IRekeyPlantedFeetProps
    extends IAutoMovieRekeyPlantedFeet.IProps {

    /**
     * Optional immutable snapshot of this exact rig/topology/clinical tables.
     */
    poseResolution?: IAutoMovieSkeletonPoseResolution.IRig;
  }

  /**
   * Prepare a rig's re-keying, which emits one corrected keyframe per admitted parallel time/pose/target sample
   * using the same unchanged skeleton topology as stance detection. Only targeted
   * leg chains are fitted; roots, expressions and other joints persist, while the
   * prior corrected pose ranks equally accurate bend choices.
   */
  export function prepareRekeyPlantedFeet(
    props: Omit<IRekeyPlantedFeetProps, "times" | "poses" | "targets">,
  ): (
    samples: Pick<IRekeyPlantedFeetProps, "times" | "poses" | "targets">,
  ) => IAutoMovieKeyframe[] {
    return plantingPrepareRekeyPlantedFeet(props);
  }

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
    rig?: AutoMovieCoreMotionKinematics.IHingedChainFitRig,
  ): (
    target: AutoMovieCoreKinematicsChains.ITwoBonePreparedTarget | null,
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
