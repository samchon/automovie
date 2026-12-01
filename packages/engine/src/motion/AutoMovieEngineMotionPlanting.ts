import type {
  AutoMovieHumanoidBone,
  IAutoMovieChainBone,
  IAutoMovieContactMask,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieFootPlant,
  IAutoMovieJointAxes,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePinStanceTargets,
  IAutoMoviePlantChain,
  IAutoMoviePlantedFeet,
  IAutoMoviePlantStanceFeet,
  IAutoMoviePrepareChainConstants,
  IAutoMoviePrepareChainRigConstants,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieRekeyPlantedFeet,
  IAutoMovieResolvePreparedChainEffectorResolvedPreparedEffectorProps,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSolvedChainPlant,
  IAutoMovieSolvePreparedChainPlantProps,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineKinematicsChains } from "../kinematics/AutoMovieEngineKinematicsChains";
import type { AutoMovieEngineSkeletonPose } from "../kinematics/AutoMovieEngineSkeletonPose";
import { assemblePlantedFeet as assemblePlantedFeetImplementation } from "./internal/assemblePlantedFeet";
import { contactMask as contactMaskImplementation } from "./internal/contactMask";
import { pinStanceTargets as pinStanceTargetsImplementation } from "./internal/pinStanceTargets";
import { placeChainPlant as placeChainPlantImplementation } from "./internal/placeChainPlant";
import { plantStanceFeet as plantStanceFeetImplementation } from "./internal/plantStanceFeet";
import { prepareChainConstants as prepareChainConstantsImplementation } from "./internal/prepareChainConstants";
import { prepareChainPlant as prepareChainPlantImplementation } from "./internal/prepareChainPlant";
import { prepareChainRigConstants as prepareChainRigConstantsImplementation } from "./internal/prepareChainRigConstants";
import { rekeyPlantedFeet as rekeyPlantedFeetImplementation } from "./internal/rekeyPlantedFeet";
import { resolvePreparedChainEffector as resolvePreparedChainEffectorImplementation } from "./internal/resolvePreparedChainEffector";
import { solvePreparedChainPlant as solvePreparedChainPlantImplementation } from "./internal/solvePreparedChainPlant";
import type { AutoMovieEngineMotionKinematics } from "./AutoMovieEngineMotionKinematics";
import type { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";

/** Public operations for detecting and correcting planted-foot contacts. */
export namespace AutoMovieEngineMotionPlanting {
  /** Assemble corrected keyframes and stance metadata around the source clip. */
  export function assemblePlantedFeet(
    motion: IAutoMovieMotion,
    keyframes: IAutoMovieKeyframe[],
    plants: IAutoMovieFootPlant[],
  ): IAutoMoviePlantedFeet {
    return assemblePlantedFeetImplementation(motion, keyframes, plants);
  }

  /** Classify resolved effector samples as stance relative to sampled ground. */
  export function contactMask(props: IAutoMovieContactMask.IProps): boolean[] {
    return contactMaskImplementation(props);
  }

  /** Pin each supported leg stance run to one model-frame contact. */
  export function pinStanceTargets(
    props: IAutoMoviePinStanceTargets.IProps,
  ): IAutoMoviePinStanceTargets.IResult {
    return pinStanceTargetsImplementation(props);
  }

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

  /** Sample, detect, pin and fit leg contacts on an admitted motion. */
  export function plantStanceFeet(
    props: IPlantStanceFeetProps,
  ): IAutoMoviePlantedFeet {
    return plantStanceFeetImplementation(props);
  }

  /**
   * The re-keying props with the optional shared FK reader and prepared rig.
   */
  export interface IRekeyPlantedFeetProps
    extends IAutoMovieRekeyPlantedFeet.IProps {
    /**
     * Optional same-operation exact FK reader shared with stance detection.
     */
    resolution?: ReturnType<
      typeof AutoMovieEngineKinematics.preparePoseResolution
    >;

    /**
     * Optional immutable snapshot of this exact rig/topology/clinical tables.
     */
    poseResolution?: IAutoMovieSkeletonPoseResolution.IRig;
  }

  /** Fit the targeted leg chains into corrected keyframes. */
  export function rekeyPlantedFeet(
    props: IRekeyPlantedFeetProps,
  ): IAutoMovieKeyframe[] {
    return rekeyPlantedFeetImplementation(props);
  }

  /** Constants prepared once for a rig and reused under any parent pose. */
  export type IChainConstants = IAutoMoviePrepareChainConstants.IConstants;

  /** Pose-dependent preparation of a reachable two-bone chain. */
  export function prepareChainPlant(
    props: Pick<
      IAutoMovieFitChainToTargetProps,
      "skeleton" | "pose" | "chain" | "topology" | "jointAxes" | "restFrames"
    >,
    resolution?: ReturnType<
      typeof import("../kinematics/AutoMovieEngineKinematics").AutoMovieEngineKinematics.preparePoseResolution
    >,
    poseResolution?: AutoMovieEngineSkeletonPose.IRig,
  ): IAutoMoviePreparedChainPlant | null {
    return prepareChainPlantImplementation(props, resolution, poseResolution);
  }

  /** Prepare rig-only constants for a directly parented two-bone chain. */
  export function prepareChainConstants(
    props: IPrepareChainConstantsProps,
  ): IChainConstants | null {
    return prepareChainConstantsImplementation(props);
  }

  /** Pose-independent records required to prepare a chain rig. */
  export type IChainRigConstantsFixed =
    IAutoMoviePrepareChainRigConstants.IFixed;

  /** Fit readers prepared once for the chain's unchanged rig. */
  export type IChainRigConstants = IAutoMoviePrepareChainRigConstants.IRig;

  /** Prepare the reusable fit readers for a chain's rig. */
  export function prepareChainRigConstants(
    props: Pick<
      IAutoMovieFitChainToTargetProps,
      "skeleton" | "chain" | "jointAxes" | "restFrames"
    >,
    fixed: IChainRigConstantsFixed | null,
  ): IChainRigConstants {
    return prepareChainRigConstantsImplementation(props, fixed);
  }

  /** Place rig-only chain constants under a pose's parent frame. */
  export function placeChainPlant(
    constants: IChainConstants,
    parent: IPlaceChainPlantParent,
  ): IAutoMoviePreparedChainPlant {
    return placeChainPlantImplementation(constants, parent);
  }

  /** Solve a prepared chain for its target and bend normal. */
  export function solvePreparedChainPlant(
    props: IAutoMovieSolvePreparedChainPlantProps,
    rig?: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
    target?: AutoMovieEngineKinematicsChains.ITwoBonePreparedTarget,
  ): IAutoMovieSolvedChainPlant | null {
    return solvePreparedChainPlantImplementation(props, rig, target);
  }

  /** Resolve the effector reached by candidate joints on a prepared chain. */
  export function resolvePreparedChainEffector(
    props: IAutoMovieResolvePreparedChainEffectorResolvedPreparedEffectorProps,
    lower?: IAutoMovieChainBone,
  ): IAutoMovieVector3 {
    return resolvePreparedChainEffectorImplementation(props, lower);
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
   * The `parent` argument of `placeChainPlant`: the world frame of the chain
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
