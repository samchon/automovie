import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieChainBone,
  IAutoMovieContactMask,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieFootPlant,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePinStanceTargets,
  IAutoMoviePlantChain,
  IAutoMoviePlantStanceFeet,
  IAutoMoviePlantedFeet,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMoviePrepareChainConstants,
  IAutoMoviePrepareChainRigConstants,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieRekeyPlantedFeet,
  IAutoMovieResolvePreparedChainEffectorResolvedPreparedEffectorProps,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSolvePreparedChainPlantProps,
  IAutoMovieSolvedChainPlant,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineKinematicsChains } from "../kinematics/AutoMovieEngineKinematicsChains";
import {
  contactMaskMotionPlanting,
} from "./internal/contactMaskMotionPlanting";
import {
  pinStanceTargetsMotionPlanting,
} from "./internal/pinStanceTargetsMotionPlanting";
import {
  placeChainPlantMotionPlanting,
} from "./internal/placeChainPlantMotionPlanting";
import {
  plantStanceFeetMotionPlanting,
} from "./internal/plantStanceFeetMotionPlanting";
import {
  prepareChainConstantsMotionPlanting,
} from "./internal/prepareChainConstantsMotionPlanting";
import {
  prepareChainRigConstantsMotionPlanting,
} from "./internal/prepareChainRigConstantsMotionPlanting";
import {
  rekeyPlantedFeetMotionPlanting,
} from "./internal/rekeyPlantedFeetMotionPlanting";
import {
  solvePreparedChainPlantMotionPlanting,
} from "./internal/solvePreparedChainPlantMotionPlanting";
import type { AutoMovieEngineMotionKinematics } from "./AutoMovieEngineMotionKinematics";
import type { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineDefaultJointAxes } from "../kinematics/AutoMovieEngineDefaultJointAxes";
import {
  normalizeJointAxesKinematics,
} from "../kinematics/internal/normalizeJointAxesKinematics";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import {
  getConstraintKinematics,
} from "../rom/internal/getConstraintKinematics";
import { resolveBoneMap } from "./internal/resolveBoneMap";
import { resolveChainEffectorBaseRotation } from "./internal/resolveChainEffectorBaseRotation";
import { resolvePreparedChainLower } from "./internal/resolvePreparedChainLower";

/** Public operations for detecting and correcting planted-foot contacts. */
export namespace AutoMovieEngineMotionPlanting {
  /** Assemble corrected keyframes and stance metadata around the source clip. */
  export function assemblePlantedFeet(
    motion: IAutoMovieMotion,
    keyframes: IAutoMovieKeyframe[],
    plants: IAutoMovieFootPlant[],
  ): IAutoMoviePlantedFeet {
    return {
      motion: {
        ...motion,
        keyframes,
      },
      plants,
    };
  }

  /** Classify resolved effector samples as stance relative to sampled ground. */
  export function contactMask(props: IAutoMovieContactMask.IProps): boolean[] {
    return contactMaskMotionPlanting(props);
  }

  /** Pin each supported leg stance run to one model-frame contact. */
  export function pinStanceTargets(
    props: IAutoMoviePinStanceTargets.IProps,
  ): IAutoMoviePinStanceTargets.IResult {
    return pinStanceTargetsMotionPlanting(props);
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
    return plantStanceFeetMotionPlanting(props);
  }

  /**
   * The re-keying props with the optional shared FK reader and prepared rig.
   */
  export interface IRekeyPlantedFeetProps
    extends IAutoMovieRekeyPlantedFeet.IProps {
    /**
     * Optional same-operation exact FK reader shared with stance detection.
     */
    resolution?: IAutoMoviePoseResolution;

    /**
     * Optional immutable snapshot of this exact rig/topology/clinical tables.
     */
    poseResolution?: IAutoMovieSkeletonPoseResolution.IRig;
  }

  /** Fit the targeted leg chains into corrected keyframes. */
  export function rekeyPlantedFeet(
    props: IRekeyPlantedFeetProps,
  ): IAutoMovieKeyframe[] {
    return rekeyPlantedFeetMotionPlanting(props);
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
    poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
  ): IAutoMoviePreparedChainPlant | null {
    const { chain }: Pick< IAutoMovieFitChainToTargetProps, "skeleton" | "pose" | "chain" | "topology" | "jointAxes" | "restFrames" > = props;
    // The limb at rest under the current parent pose: zero its own articulation
    // so the recovered world rotations carry the torso pose but not the limb's.
    const zeroed: IAutoMoviePose = {
      skeleton: props.pose.skeleton,
      root: props.pose.root,
      joints: props.pose.joints.filter(
        (j: IAutoMovieJointPose): boolean =>
          j.bone !== chain.upper && j.bone !== chain.lower,
      ),
    };
    const map: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      poseResolution === undefined
        ? resolveBoneMap(
            props.skeleton,
            zeroed,
            props.topology,
            props.jointAxes,
            props.restFrames,
            resolution,
          )
        : poseResolution.resolveMap(
            zeroed,
            resolution,
            new Set([chain.upper, chain.lower, chain.effector]),
          );
    const upper: IAutoMovieResolvedBone | undefined = map.get(chain.upper);
    const lower: IAutoMovieResolvedBone | undefined = map.get(chain.lower);
    const effector: IAutoMovieResolvedBone | undefined = map.get(chain.effector);
    if (upper === undefined || lower === undefined || effector === undefined)
      return null;
    if (
      resolveChainEffectorBaseRotation.isDescendant(
        props.topology,
        chain.upper,
        chain.lower,
      ) === false ||
      resolveChainEffectorBaseRotation.isDescendant(
        props.topology,
        chain.lower,
        chain.effector,
      ) === false
    )
      return null;

    const upperInverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      upper.worldRotation,
    );
    const lowerInverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      lower.worldRotation,
    );

    // The same fixed-frame recovery serves readers that already resolved the
    // authored pose, so standalone FK admission need not be reordered.
    const effectorBaseRotation: IAutoMovieQuaternion =
      resolveChainEffectorBaseRotation.fromPrepared(
        props,
        lower,
        effector,
        lowerInverse,
        resolution,
        poseResolution,
      );
    return {
      chain,
      upper,
      lower,
      upperDomain: {
        bone: chain.upper,
        constraint: getConstraintKinematics(
          chain.upper,
          props.skeleton.bones.find(
            (bone: IAutoMovieBone): boolean => bone.bone === chain.upper,
          )?.constraint ?? null,
        ),
      },
      lowerDomain: {
        bone: chain.lower,
        constraint: getConstraintKinematics(
          chain.lower,
          props.skeleton.bones.find(
            (bone: IAutoMovieBone): boolean => bone.bone === chain.lower,
          )?.constraint ?? null,
        ),
      },
      end: effector.worldPosition,
      hinge: AutoMovieEngineQuaternion.rotateVector(
        lower.worldRotation,
        normalizeJointAxesKinematics(
          props.jointAxes?.[chain.lower] ?? AutoMovieEngineDefaultJointAxes,
          "prepareChainPlant axes",
        ).flexion,
      ),
      lowerOffset: AutoMovieEngineQuaternion.rotateVector(
        upperInverse,
        AutoMovieEngineVector3.subtract(lower.worldPosition, upper.worldPosition),
      ),
      lowerRotation: AutoMovieEngineQuaternion.multiply(upperInverse, lower.worldRotation),
      effectorOffset: AutoMovieEngineQuaternion.rotateVector(
        lowerInverse,
        AutoMovieEngineVector3.subtract(effector.worldPosition, lower.worldPosition),
      ),
      effectorBaseRotation,
    };
  }

  /** Prepare rig-only constants for a directly parented two-bone chain. */
  export function prepareChainConstants(
    props: IPrepareChainConstantsProps,
  ): IChainConstants | null {
    return prepareChainConstantsMotionPlanting(props);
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
    return prepareChainRigConstantsMotionPlanting(props, fixed);
  }

  /** Place rig-only chain constants under a pose's parent frame. */
  export function placeChainPlant(
    constants: IChainConstants,
    parent: IPlaceChainPlantParent,
  ): IAutoMoviePreparedChainPlant {
    return placeChainPlantMotionPlanting(constants, parent);
  }

  /** Solve a prepared chain for its target and bend normal. */
  export function solvePreparedChainPlant(
    props: IAutoMovieSolvePreparedChainPlantProps,
    rig?: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
    target?: AutoMovieEngineKinematicsChains.ITwoBonePreparedTarget,
  ): IAutoMovieSolvedChainPlant | null {
    return solvePreparedChainPlantMotionPlanting(props, rig, target);
  }

  /** Resolve the effector reached by candidate joints on a prepared chain. */
  export function resolvePreparedChainEffector(
    props: IAutoMovieResolvePreparedChainEffectorResolvedPreparedEffectorProps,
    lower?: IAutoMovieChainBone,
  ): IAutoMovieVector3 {
    const frame: IAutoMovieChainBone = lower ?? resolvePreparedChainLower(props);
    return AutoMovieEngineVector3.add(
      frame.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(frame.worldRotation, props.prepared.effectorOffset),
    );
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
