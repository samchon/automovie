import {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
  type AutoMovieClinicalAxis,
  type IAutoMovieBone,
  type IAutoMovieChainBone,
  type IAutoMovieContactMask,
  type IAutoMovieFitChainToTargetProps,
  type IAutoMovieFootLeg,
  type IAutoMovieFootPlant,
  type IAutoMovieJointAxes,
  type IAutoMovieJointPose,
  type IAutoMovieJointRotationDomain,
  type IAutoMovieJointRotationFrame,
  type IAutoMovieKeyframe,
  type IAutoMovieMotion,
  type IAutoMovieMotionSample,
  type IAutoMoviePinStanceTargets,
  type IAutoMoviePlantChain,
  type IAutoMoviePlantStanceFeet,
  type IAutoMoviePlantedFeet,
  type IAutoMoviePose,
  type IAutoMoviePrepareChainConstants,
  type IAutoMoviePrepareChainRigConstants,
  type IAutoMoviePrepareJointRotationProjection,
  type IAutoMoviePreparedChainPlant,
  type IAutoMovieQuaternion,
  type IAutoMovieRekeyPlantedFeet,
  type IAutoMovieResolvedBone,
  type IAutoMovieResolvedBones,
  type IAutoMovieResolvedJointAngles,
  type IAutoMovieRestFrame,
  type IAutoMovieSkeleton,
  type IAutoMovieSkeletonPoseResolution,
  type IAutoMovieSkeletonTopology,
  type IAutoMovieSolvePreparedChainPlantProps,
  type IAutoMovieSolvedChainPlant,
  type IAutoMovieTimedGround,
  type IAutoMovieTwoBoneArticulation,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineDefaultJointAxes } from "../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineHumanoidJointAxes } from "../kinematics/AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKinematicsChains } from "../kinematics/AutoMovieEngineKinematicsChains";
import { AutoMovieEngineKinematicsJointRotation } from "../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineSwingTwistRange } from "../kinematics/AutoMovieEngineSwingTwistRange";
import { prepareHingedArmSpan } from "../internal/hinged-arm-fit/prepareHingedArmSpan";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineSpace } from "../space/AutoMovieEngineSpace";
import { AutoMovieEngineHumanoidLegChains } from "./AutoMovieEngineHumanoidLegChains";
import { AutoMovieEngineMotionDistalTwist } from "./AutoMovieEngineMotionDistalTwist";
import { AutoMovieEngineMotionJointProjection } from "./AutoMovieEngineMotionJointProjection";
import type { AutoMovieEngineMotionKinematics } from "./AutoMovieEngineMotionKinematics";
import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";
import { STATIC_SUPPORT_HEIGHT_EPSILON } from "../internal/motion-stance/STATIC_SUPPORT_HEIGHT_EPSILON";
import { prepareBoneMap } from "../internal/motion-retargeting/prepareBoneMap";
import { prepareChainFitWorkspace } from "../internal/motion-chain/prepareChainFitWorkspace";
import { prepareSolveChainFit } from "./internal/prepareSolveChainFit";
import { resolveChainEffectorBaseRotation } from "./internal/resolveChainEffectorBaseRotation";
import { sampleStanceTimes } from "../internal/motion-stance/sampleStanceTimes";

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

  /**
   * Prepare an effector's contact, which classifies each resolved sample as
   * stance when its model-frame Y is at or below sampled ground plus nonnegative
   * tolerance. Missing effectors are false; callback exceptions propagate.
   */
  export function prepareContactMask(
    props: Omit<IAutoMovieContactMask.IProps, "resolved">,
  ): (resolved: IAutoMovieContactMask.IProps["resolved"]) => boolean[] {
    const { groundAt, tolerance } = props;
    const index: number = AutoMovieEngineBoneIndex[props.effector];
    if (tolerance < 0)
      throw new Error("contact tolerance must be non-negative");
    const height: ReadContactHeight = prepareContactHeight(
      index,
      groundAt,
      tolerance,
    );
    return (resolved: IAutoMovieContactMask.IProps["resolved"]): boolean[] =>
      resolved.map(
        (bones: readonly (IContactPoint | undefined)[]): boolean =>
          height(bones) !== null,
      );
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
    return preparePinLegs(props)(props.times);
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
    const groundAt: (x: number, z: number) => number =
      AutoMovieEngineSpace.groundFunction(props.groundY ?? DEFAULT_GROUND_Y);
    const tolerance: number = props.tolerance ?? DEFAULT_STANCE_TOLERANCE;
    const legs: readonly IAutoMovieFootLeg[] = props.legs ?? DEFAULT_LEGS;
    if (tolerance < 0)
      throw new Error("contact tolerance must be non-negative");

    if (props.sampleRate !== undefined && props.sampleRate <= 0)
      throw new Error(`sampleRate must be > 0, but was ${props.sampleRate}`);

    const topology: IAutoMovieSkeletonTopology =
      AutoMovieEngineKinematics.indexSkeletonTopology(props.skeleton);
    const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand | undefined =
      props.poseResolution?.prepareBones(
        legs.map((leg: IAutoMovieFootLeg): AutoMovieHumanoidBone => leg.foot),
      );
    const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
      demand === undefined
        ? prepareBoneMap(
            props.skeleton,
            topology,
            props.jointAxes,
            props.restFrames,
          )
        : (pose: IAutoMoviePose): IAutoMovieResolvedBones => demand.map(pose);
    const rekey: ReturnType<typeof prepareRekeyPlantedFeet> =
      prepareRekeyPlantedFeet({
        skeleton: props.skeleton,
        topology,
        legs,
        jointAxes: props.jointAxes,
        restFrames: props.restFrames,
        poseResolution: props.poseResolution,
      });
    const support: IAutoMovieTimedGround | undefined = props.support;
    const pin: (times: readonly number[]) => PinStance = preparePinLegs({
      legs,
      groundAt,
      support,
      tolerance,
    });
    const { sampleRate } = props;
    return (
      motion: IAutoMovieMotion,
      openingPlants?: IPlantStanceFeetProps["openingPlants"],
    ): IAutoMoviePlantedFeet => {
      const times: number[] = sampleStanceTimes(
        motion.duration,
        sampleRate,
        support?.boundaries,
      );
      const pinOnClock: PinStance = pin(times);
      const sample: (t: number) => IAutoMovieMotionSample =
        AutoMovieEngineMotionSampling.prepareSampleMotion(motion);
      const poses: IAutoMovieMotionSample[] = times.map(
        (t: number): IAutoMovieMotionSample => sample(t),
      );
      if (support !== undefined)
        poses.forEach((sampled: IAutoMovieMotionSample, i: number): void => {
          support.at(
            times[i]!,
            sampled.pose.root?.translation ?? { x: 0, y: 0, z: 0 },
            "root",
          );
        });
      const resolved: IAutoMovieResolvedBones[] =
        poses.map(
          (
            sampled: IAutoMovieMotionSample,
          ): IAutoMovieResolvedBones => resolve(sampled.pose),
        );

      const openingTargets: (IAutoMovieVector3 | undefined)[] = [];
      for (const plant of openingPlants ?? [])
        openingTargets[AutoMovieEngineBoneIndex[plant.foot]] = plant.position;

      // A stance run per leg pinned to its start contact; per-frame solve targets.
      const { plants, targets }: IAutoMoviePinStanceTargets.IResult =
        pinOnClock(resolved, openingTargets);

      const keyframes: IAutoMovieKeyframe[] = rekey({ times, poses, targets });

      return AutoMovieEngineMotionPlanting.assemblePlantedFeet(
        motion,
        keyframes,
        plants,
      );
    };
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
    const plantedJoints: ReturnType<typeof preparePlantedJoints> =
      preparePlantedJoints(
        props.skeleton,
        props.legs,
        props.topology,
        props.jointAxes,
        props.restFrames,
        props.poseResolution,
      );
    return ({
      times,
      poses,
      targets,
    }: Pick<
      IRekeyPlantedFeetProps,
      "times" | "poses" | "targets"
    >): IAutoMovieKeyframe[] => {
      const keyframes: IAutoMovieKeyframe[] = [];
      for (const [index, time] of times.entries()) {
        const sampled: IAutoMovieMotionSample = poses[index]!;
        keyframes.push({
          time,
          pose: {
            skeleton: sampled.pose.skeleton,
            root: sampled.pose.root,
            // The prior corrected pose is the keyframe's before this one.
            joints: plantedJoints(
              sampled.pose,
              targets[index]!,
              keyframes[index - 1]?.pose,
            ),
          },
          expression: sampled.expression,
          easing: "linear",
          bezier: null,
        });
      }
      return keyframes;
    };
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
    const { chain } = props;
    const upperIndex: number = AutoMovieEngineBoneIndex[chain.upper];
    const lowerIndex: number = AutoMovieEngineBoneIndex[chain.lower];
    const effectorIndex: number = AutoMovieEngineBoneIndex[chain.effector];
    const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand | undefined =
      poseResolution?.prepareBones([chain.upper, chain.lower, chain.effector]);
    const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
      demand === undefined
        ? prepareBoneMap(
            props.skeleton,
            props.topology,
            props.jointAxes,
            props.restFrames,
          )
        : (pose: IAutoMoviePose): IAutoMovieResolvedBones => demand.map(pose);
    const descends: boolean =
      resolveChainEffectorBaseRotation.isDescendant(
        props.topology,
        chain.upper,
        chain.lower,
      ) !== false &&
      resolveChainEffectorBaseRotation.isDescendant(
        props.topology,
        chain.lower,
        chain.effector,
      ) !== false;
    function domainOf(
      bone: AutoMovieHumanoidBone,
    ): IAutoMovieJointRotationDomain {
      return {
        bone,
        constraint: AutoMovieEngineKinematics.getConstraint(
          bone,
          props.skeleton.bones.find(
            (candidate: IAutoMovieBone): boolean => candidate.bone === bone,
          )?.constraint ?? null,
        ),
      };
    }
    const upperDomain: IAutoMovieJointRotationDomain = domainOf(chain.upper);
    const lowerDomain: IAutoMovieJointRotationDomain = domainOf(chain.lower);
    const axes: IAutoMovieJointAxes =
      props.jointAxes?.[chain.lower] ?? AutoMovieEngineDefaultJointAxes;

    // Axes the basis refuses are refused at the read, after the pose's own
    // admission and the chain's.
    const hinge: IAutoMovieVector3 | undefined =
      AutoMovieEngineKinematics.validateJointAxesBasis(
        axes,
        "prepareChainPlant axes",
      ).length === 0
        ? AutoMovieEngineKinematics.normalizeJointAxes(
            axes,
            "prepareChainPlant axes",
          ).flexion
        : undefined;
    const baseRotation: ReturnType<
      typeof resolveChainEffectorBaseRotation.prepareFromPrepared
    > = resolveChainEffectorBaseRotation.prepareFromPrepared(
      props,
      poseResolution,
    );
    return (pose: IAutoMoviePose): IAutoMoviePreparedChainPlant | null => {
    // The limb at rest under the current parent pose: zero its own articulation
    // so the recovered world rotations carry the torso pose but not the limb's.
      const zeroed: IAutoMoviePose = {
      skeleton: pose.skeleton,
      root: pose.root,
      joints: pose.joints.filter(
        (j: IAutoMovieJointPose): boolean =>
          j.bone !== chain.upper && j.bone !== chain.lower,
      ),
    };
      const resolved: IAutoMovieResolvedBones = resolve(zeroed);
      const upper: IAutoMovieResolvedBone | undefined = resolved[upperIndex];
      const lower: IAutoMovieResolvedBone | undefined = resolved[lowerIndex];
      const effector: IAutoMovieResolvedBone | undefined =
      resolved[effectorIndex];
      if (upper === undefined || lower === undefined || effector === undefined)
      return null;
      if (!descends) return null;

      const upperInverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        upper.worldRotation,
      );
      const lowerInverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        lower.worldRotation,
      );

    // The same fixed-frame recovery serves readers that already resolved the
    // authored pose, so standalone FK admission need not be reordered.
      const effectorBaseRotation: IAutoMovieQuaternion = baseRotation(
        pose,
        lower,
        effector,
        lowerInverse,
      );
      return {
      chain,
      upper,
      lower,
      upperDomain,
      lowerDomain,
      end: effector.worldPosition,
      hinge: AutoMovieEngineQuaternion.rotateVector(
        lower.worldRotation,
        hinge ??
          AutoMovieEngineKinematics.normalizeJointAxes(
            axes,
            "prepareChainPlant axes",
          ).flexion,
      ),
      lowerOffset: AutoMovieEngineQuaternion.rotateVector(
        upperInverse,
        AutoMovieEngineVector3.subtract(
          lower.worldPosition,
          upper.worldPosition,
        ),
      ),
      lowerRotation: AutoMovieEngineQuaternion.multiply(
        upperInverse,
        lower.worldRotation,
      ),
      effectorOffset: AutoMovieEngineQuaternion.rotateVector(
        lowerInverse,
        AutoMovieEngineVector3.subtract(
          effector.worldPosition,
          lower.worldPosition,
        ),
      ),
      effectorBaseRotation,
    };
    };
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
    const { chain }: AutoMovieEngineMotionPlanting.IPrepareChainConstantsProps =
      props;
    let upper: IAutoMovieBone | undefined;
    let lower: IAutoMovieBone | undefined;
    let effector: IAutoMovieBone | undefined;
    for (const bone of props.skeleton.bones)
      if (bone.bone === chain.upper) upper = bone;
      else if (bone.bone === chain.lower) lower = bone;
      else if (bone.bone === chain.effector) effector = bone;
    if (upper === undefined || lower === undefined || effector === undefined)
      return null;
    if (lower.parent !== chain.upper || effector.parent !== chain.lower)
      return null;
    const upperDomain: IAutoMovieJointRotationDomain = {
      bone: chain.upper,
      constraint: AutoMovieEngineKinematics.getConstraint(
        chain.upper,
        upper.constraint ?? null,
      ),
    };
    const lowerDomain: IAutoMovieJointRotationDomain = {
      bone: chain.lower,
      constraint: AutoMovieEngineKinematics.getConstraint(
        chain.lower,
        lower.constraint ?? null,
      ),
    };
    const effectorBaseRotation: IAutoMovieQuaternion = {
      ...effector.rest.rotation,
    };
    return {
      chain,
      parent: upper.parent,
      upperTranslation: { ...upper.rest.translation },
      upperRotation: { ...upper.rest.rotation },
      lowerOffset: { ...lower.rest.translation },
      lowerRotation: { ...lower.rest.rotation },
      effectorOffset: { ...effector.rest.translation },
      effectorBaseRotation,
      hinge: AutoMovieEngineKinematics.normalizeJointAxes(
        props.jointAxes?.[chain.lower] ?? AutoMovieEngineDefaultJointAxes,
        "prepareChainConstants axes",
      ).flexion,
      upperDomain,
      lowerDomain,

      // The fit's rig-only readers over the same rest records and tables.
      rig: AutoMovieEngineMotionPlanting.prepareChainRigConstants(
        {
          skeleton: props.skeleton,
          chain,
          jointAxes: props.jointAxes,
          restFrames: props.restFrames,
        },
        {
          upperDomain,
          lowerDomain,
          effectorBaseRotation,
          lowerOffset: lower.rest.translation,
          lowerRotation: lower.rest.rotation,
          effectorOffset: effector.rest.translation,
        },
      ),
    };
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
    function recordOf(bone: AutoMovieHumanoidBone): IAutoMovieBone | undefined {
      return props.skeleton.bones.find(
        (candidate: IAutoMovieBone): boolean => candidate.bone === bone,
      );
    }
    function domainOf(
      bone: AutoMovieHumanoidBone,
      record: IAutoMovieBone | undefined,
    ): IAutoMovieJointRotationDomain {
      return fixed !== null && bone === props.chain.upper
        ? fixed.upperDomain
        : fixed !== null && bone === props.chain.lower
          ? fixed.lowerDomain
          : {
              bone,
              constraint: AutoMovieEngineKinematics.getConstraint(
                bone,
                record?.constraint ?? null,
              ),
            };
    }
    function basisOf(
      bone: AutoMovieHumanoidBone,
      path: string,
    ): IAutoMovieJointAxes {
      return AutoMovieEngineKinematics.normalizeJointAxes(
        props.jointAxes?.[bone] ?? AutoMovieEngineDefaultJointAxes,
        path,
      );
    }
    const clampAxes: Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
    > = AutoMovieEngineKinematics.skeletonJointAxes(
      props.skeleton,
      AutoMovieEngineHumanoidJointAxes,
    );

    /*
     * The swing-twist frame of a gated bone, prepared with its region.
     */
    function rangeOf(
      bone: AutoMovieHumanoidBone,
      domain: IAutoMovieJointRotationDomain,
      axes: IAutoMovieJointAxes | undefined,
    ): IAutoMovieJointRotationFrame | undefined {
      const constraint: IAutoMovieJointRotationDomain["constraint"] =
        domain.constraint;
      if (
        constraint === null ||
        constraint.swingTwist === undefined ||
        constraint.swingTwist === null
      )
        return undefined;
      const frame: IAutoMovieJointRotationFrame | undefined =
        AutoMovieEngineSwingTwistRange.fromAxes(bone, axes);
      return frame === undefined
        ? undefined
        : AutoMovieEngineSwingTwistRange.prepare(bone, frame, constraint);
    }
    function prepareJoint(bone: AutoMovieHumanoidBone): IChainRigJoint {
      const record: IAutoMovieBone | undefined = recordOf(bone);
      const domain: IAutoMovieJointRotationDomain = domainOf(bone, record);
      const frame: IAutoMovieRestFrame | undefined = props.restFrames?.[bone];
      const basis: IAutoMovieJointAxes = basisOf(
        bone,
        "jointToQuaternion axes",
      );
      const range: IAutoMovieJointRotationFrame | undefined = rangeOf(
        bone,
        domain,
        clampAxes[bone],
      );
      return {
        record,
        domain,
        basis,
        frame,
        compose:
          AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
            basis,
            frame,
          ),
        clamp: AutoMovieEngineKinematics.prepareClampJointToSkeletonResolved(
          bone,
          record,
          (): IAutoMovieJointRotationFrame | undefined => range,
        ),
        overshoot: AutoMovieEngineKinematics.prepareJointRomOvershoot(
          bone,
          domain.constraint,
        ),
        rotatedOvershoot: AutoMovieEngineKinematics.prepareRotatedJointRomScan(
          bone,
          domain.constraint,
        ),
      };
    }
    const chain: IAutoMoviePlantChain = props.chain;
    const upper: IChainRigJoint = prepareJoint(chain.upper);
    const lower: IChainRigJoint = prepareJoint(chain.lower);
    const effector: IChainRigJoint = prepareJoint(chain.effector);
    function boundJoint(bone: AutoMovieHumanoidBone): IChainRigJoint | undefined {
      if (bone === chain.upper) return upper;
      if (bone === chain.lower) return lower;
      if (bone === chain.effector) return effector;
      return undefined;
    }
    function jointOf(bone: AutoMovieHumanoidBone): IChainRigJoint {
      return boundJoint(bone) ?? prepareJoint(bone);
    }
    function jointBasis(
      bone: AutoMovieHumanoidBone,
      path: string,
    ): IAutoMovieJointAxes {
      return boundJoint(bone)?.basis ?? basisOf(bone, path);
    }
    const effectorRest: IAutoMovieQuaternion =
      fixed?.effectorBaseRotation ??
      effector.record?.rest.rotation ??
      AutoMovieEngineQuaternion.identity();
    const project: IAutoMoviePrepareJointRotationProjection.IProjector =
      AutoMovieEngineMotionJointProjection.prepare({
        domain: effector.domain,
        basis: effector.basis,
        frame: props.restFrames?.[props.chain.effector],
        clamp: effector.clamp,
      });
    const distal: AutoMovieEngineMotionDistalTwist.IPrepared =
      AutoMovieEngineMotionDistalTwist.prepare({
        effectorRest,
        effectorBasis: effector.basis,
        effectorFrame: props.restFrames?.[props.chain.effector],
      });
    const restInverse: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(effectorRest);
    const upperRange: IAutoMovieJointRotationFrame | undefined = rangeOf(
      props.chain.upper,
      upper.domain,
      AutoMovieEngineHumanoidJointAxes[props.chain.upper],
    );
    const rig: IAutoMoviePrepareChainRigConstants.IRig = {
      span:
        fixed === null
          ? null
          : prepareHingedArmSpan({
              midOffset: fixed.lowerOffset,
              midRest: fixed.lowerRotation,
              endOffset: fixed.effectorOffset,
              hinge: (
                props.jointAxes?.[props.chain.lower] ??
                AutoMovieEngineDefaultJointAxes
              ).flexion,
            }),
      bone: (bone: AutoMovieHumanoidBone): IAutoMovieBone | undefined =>
        jointOf(bone).record,
      domain: (bone: AutoMovieHumanoidBone): IAutoMovieJointRotationDomain =>
        jointOf(bone).domain,
      basis: jointBasis,
      composer: (
        bone: AutoMovieHumanoidBone,
        frame: IAutoMovieRestFrame | undefined,
      ): ((
        joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
      ) => IAutoMovieQuaternion) => {
        const joint: IChainRigJoint = jointOf(bone);
        return joint.frame === frame
          ? joint.compose
          : AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
              joint.basis,
              frame,
            );
      },
      jointBasis,
      clamp: (
        bone: AutoMovieHumanoidBone,
      ): ((joint: IAutoMovieJointPose) => IAutoMovieJointPose) =>
        jointOf(bone).clamp,
      overshoot: (
        bone: AutoMovieHumanoidBone,
      ): ((
        joint: IAutoMovieJointPose,
        rotation?: IAutoMovieQuaternion,
      ) => number) => jointOf(bone).overshoot,
      rotatedOvershoot: (
        bone: AutoMovieHumanoidBone,
      ): ((rotation: IAutoMovieQuaternion) => number) | null =>
        jointOf(bone).rotatedOvershoot,
      effectorProjection:
        (): IAutoMoviePrepareJointRotationProjection.IProjector => project,
      effectorRestInverse: (): IAutoMovieQuaternion => restInverse,
      distalTwist: (): AutoMovieEngineMotionDistalTwist.IPrepared => distal,
      hingeRange: (
        read: () => IPrepareChainRigConstantsHingeRangeReadResult | null,
      ): IPrepareChainRigConstantsHingeRangeResult | null => read(),
      upperRange,
    };
    return rig;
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
    return (parent: IPlaceChainPlantParent): IAutoMoviePreparedChainPlant => {
      const upperRotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.multiply(
        parent.worldRotation,
        constants.upperRotation,
      );
      const upperPosition: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        parent.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          parent.worldRotation,
          constants.upperTranslation,
        ),
      );
      const lowerRotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.multiply(
        upperRotation,
        constants.lowerRotation,
      );
      const lowerPosition: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        upperPosition,
        AutoMovieEngineQuaternion.rotateVector(
          upperRotation,
          constants.lowerOffset,
        ),
      );
      return {
        chain: constants.chain,
        upper: {
          bone: constants.chain.upper,
          localRotation: constants.upperRotation,
          worldPosition: upperPosition,
          worldRotation: upperRotation,
        },
        lower: {
          bone: constants.chain.lower,
          localRotation: constants.lowerRotation,
          worldPosition: lowerPosition,
          worldRotation: lowerRotation,
        },
        upperDomain: constants.upperDomain,
        lowerDomain: constants.lowerDomain,
        end: AutoMovieEngineVector3.add(
          lowerPosition,
          AutoMovieEngineQuaternion.rotateVector(
            lowerRotation,
            constants.effectorOffset,
          ),
        ),
        hinge: AutoMovieEngineQuaternion.rotateVector(
          lowerRotation,
          constants.hinge,
        ),
        lowerOffset: constants.lowerOffset,
        lowerRotation: constants.lowerRotation,
        effectorOffset: constants.effectorOffset,
        effectorBaseRotation: constants.effectorBaseRotation,
        rig: constants.rig,
      };
    };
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
    rig?: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
  ): (
    target: AutoMovieEngineKinematicsChains.ITwoBonePreparedTarget | null,
    bendNormal?: IAutoMovieVector3,
  ) => IAutoMovieSolvedChainPlant | null {
    const { chain, hinge, upperDomain, lowerDomain } = props.prepared;
    const upperAngles: ReturnType<typeof preparePlantAngles> =
      preparePlantAngles(props, rig, chain.upper, upperDomain);
    const lowerAngles: ReturnType<typeof preparePlantAngles> =
      preparePlantAngles(props, rig, chain.lower, lowerDomain);
    return (
      target: AutoMovieEngineKinematicsChains.ITwoBonePreparedTarget | null,
      bendNormal?: IAutoMovieVector3,
    ): IAutoMovieSolvedChainPlant | null => {
      if (target === null) return null;
      const articulation: IAutoMovieTwoBoneArticulation =
        target.solve(bendNormal);
      return {
        hinge,
        upper: { bone: chain.upper, ...upperAngles(articulation.upper) },
        lower: { bone: chain.lower, ...lowerAngles(articulation.lower) },
      };
    };
  }

  /**
   * Prepare a chain's effector, read from the mid frame its candidate joints give
   * (`prepareResolvePreparedChainLower`).
   */
  export function prepareResolvePreparedChainEffector(
    prepared: Pick<IAutoMoviePreparedChainPlant, "effectorOffset">,
  ): (lower: IAutoMovieChainBone) => IAutoMovieVector3 {
    const { effectorOffset } = prepared;
    return (lower: IAutoMovieChainBone): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        lower.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          lower.worldRotation,
          effectorOffset,
        ),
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

  /** Bind leg slots and ground before receiving the clip's sample clock. */
  function preparePinLegs(
    props: Pick<
      IAutoMoviePinStanceTargets.IProps,
      "legs" | "groundAt" | "tolerance" | "support"
    >,
  ): (times: readonly number[]) => PinStance {
    const legs: readonly IPinLeg[] = props.legs.map(
      ({ foot }: IAutoMovieFootLeg): IPinLeg => ({
        foot,
        index: AutoMovieEngineBoneIndex[foot],
      }),
    );
    const { groundAt, tolerance, support } = props;
    if (support !== undefined)
      return preparePinTimedStanceTargets(legs, tolerance, support);
    if (legs.length !== 0 && tolerance < 0)
      throw new Error("contact tolerance must be non-negative");
    const fixed: readonly IStaticPinLeg[] = legs.map(
      (leg: IPinLeg): IStaticPinLeg => ({
        ...leg,
        height: prepareContactHeight(leg.index, groundAt, tolerance),
      }),
    );
    return (times: readonly number[]): PinStance =>
      preparePinStaticStanceTargets(fixed, times);
  }

  /** Prepare static pinning on the clip's sampling clock. */
  function preparePinStaticStanceTargets(
    legs: readonly IStaticPinLeg[],
    times: readonly number[],
  ): PinStance {
    const steps: readonly number[] = sampleSteps(times);
    return (
      resolved: IAutoMoviePinStanceTargets.IProps["resolved"],
      openingTargets?: IAutoMoviePinStanceTargets.IProps["openingTargets"],
    ): IAutoMoviePinStanceTargets.IResult => {
      const plants: IAutoMovieFootPlant[] = [];
      const targets: (IAutoMovieVector3 | undefined)[][] = times.map(
        (): undefined[] => [],
      );

      for (const { foot, index, height } of legs) {
        const heights: (number | null)[] = resolved.map(height);
        for (const run of stanceRuns(heights)) {
          const startFoot: IAutoMovieVector3 =
            resolved[run.start]![index]!.worldPosition;
          const carried: IAutoMovieVector3 | undefined =
            run.start === 0 ? openingTargets?.[index] : undefined;
          const target: IAutoMovieVector3 =
            carried === undefined
              ? {
                  x: startFoot.x,
                  y: heights[run.start]!,
                  z: startFoot.z,
                }
              : { ...carried };
          for (let f: number = run.start; f <= run.end; ++f)
            targets[f]![index] = target;
          // The sample before a run is in swing by construction, so the step into
          // the run's first sample is the foot's approach to the ground.
          const swing: IAutoMovieVector3 | undefined =
            run.start === 0
              ? undefined
              : resolved[run.start - 1]![index]?.worldPosition;
          plants.push({
            foot,
            start: times[run.start]!,
            end: times[run.end]!,
            position: target,
            ...(swing === undefined
              ? {}
              : {
                  touchdown: stepVelocity(
                    swing,
                    startFoot,
                    steps[run.start]!,
                  ),
                }),
          });
        }
      }

      return { plants, targets };
    };
  }
}

/*
 * Contact classification observes position only; full FK frames remain valid
 * inputs.
 */
type IContactPoint =
  | IAutoMovieResolvedBone
  | Pick<IAutoMovieResolvedBone, "worldPosition">;

/** The height of an admitted contact, or null for an absent or swinging foot. */
type ReadContactHeight = (bones: readonly (IContactPoint | undefined)[]) =>
  number | null;

function prepareContactHeight(
  index: number,
  groundAt: (x: number, z: number) => number,
  tolerance: number,
): ReadContactHeight {
  return (bones: readonly (IContactPoint | undefined)[]): number | null => {
    const point: IAutoMovieVector3 | undefined = bones[index]?.worldPosition;
    if (point === undefined) return null;
    const height: number = groundAt(point.x, point.z);
    return point.y <= height + tolerance ? height : null;
  };
}

/*
 * Prepare legs on the scope clock, which track each contacting foot and reuse a
 * pin while its surface remains eligible.
 */
function preparePinTimedStanceTargets(
  feet: readonly IPinLeg[],
  tolerance: number,
  support: NonNullable<IAutoMoviePinStanceTargets.IProps["support"]>,
): (times: readonly number[]) => AutoMovieEngineMotionPlanting.PinStance {
  const boundaries: readonly number[] = [...support.boundaries].sort(
    (a: number, b: number): number => a - b,
  );
  const firstBoundary: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      boundaries.length,
      (index: number): number => boundaries[index]!,
    );
  return (times: readonly number[]): AutoMovieEngineMotionPlanting.PinStance => {
    const steps: readonly number[] = sampleSteps(times);
    const bounded: readonly boolean[] = times.map(
      (time: number): boolean => boundaries[firstBoundary(time)] === time,
    );
    return (
      resolved: IAutoMoviePinStanceTargets.IProps["resolved"],
      openingTargets?: IAutoMoviePinStanceTargets.IProps["openingTargets"],
    ): IAutoMoviePinStanceTargets.IResult => {
      const plants: IAutoMovieFootPlant[] = [];
      const targets: (IAutoMovieVector3 | undefined)[][] = times.map(
        (): undefined[] => [],
      );
      for (const { foot, index } of feet) {
        let active: IAutoMovieFootPlant | null = null;
        // The previous sample's foot while it was in swing, or undefined while it
        // was in stance or unsampled: only a run entered from swing touches down.
        let swing: IAutoMovieVector3 | undefined;
        for (const [i, time] of times.entries()) {
          const point: IAutoMovieVector3 | undefined =
            resolved[i]![index]?.worldPosition;
          const height: number | null =
            point === undefined ? null : support.at(time, point, "foot");

          if (
            point === undefined ||
            height === null ||
            point.y > height + tolerance
          ) {
            active = null;
            swing = point;
            continue;
          }
          if (active !== null && bounded[i]!) {
            const retained: number | null = support.at(
              time,
              active.position,
              "foot",
            );
            if (
              retained === null ||
              Math.abs(retained - active.position.y) > STATIC_SUPPORT_HEIGHT_EPSILON
            )
              active = null;
          }
          if (active === null) {
            const carried: IAutoMovieVector3 | undefined =
              i === 0 ? openingTargets?.[index] : undefined;
            const target: IAutoMovieVector3 =
              carried === undefined
                ? { x: point.x, y: height, z: point.z }
                : { ...carried };
            active = {
              foot,
              start: time,
              end: time,
              position: target,
              ...(swing === undefined
                ? {}
                : {
                    touchdown: stepVelocity(
                      swing,
                      point,
                      steps[i]!,
                    ),
                  }),
            };
            plants.push(active);
          }
          swing = undefined;
          active.end = time;
          targets[i]![index] = active.position;
        }
      }
      return { plants, targets };
    };
  };
}

/*
 * One pinned foot and its bone's index.
 */
interface IPinLeg {
  foot: AutoMovieHumanoidBone;
  index: number;
}

/** A leg's bound contact classifier on a fixed ground. */
interface IStaticPinLeg extends IPinLeg {
  height: ReadContactHeight;
}

/** Elapsed seconds from each preceding sample. */
function sampleSteps(times: readonly number[]): number[] {
  return times.map((time: number, index: number): number =>
    index === 0 ? 0 : time - times[index - 1]!,
  );
}

/*
 * The foot's mean velocity over one sample step, from its swing sample to its
 * first stance sample.
 */
function stepVelocity(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  duration: number,
): IAutoMovieVector3 {
  return {
    x: (to.x - from.x) / duration,
    y: (to.y - from.y) / duration,
    z: (to.z - from.z) / duration,
  };
}

/*
 * Contiguous runs of admitted heights, as inclusive sample index ranges.
 */
function stanceRuns(heights: readonly (number | null)[]): IStanceRun[] {
  const runs: IStanceRun[] = [];
  let start: number = -1;
  heights.forEach((height: number | null, index: number): void => {
    if (height !== null && start === -1) start = index;
    else if (height === null && start !== -1) {
      runs.push({ start, end: index - 1 });
      start = -1;
    }
  });
  if (start !== -1) runs.push({ start, end: heights.length - 1 });
  return runs;
}

interface IStanceRun {
  start: number;
  end: number;
}

const DEFAULT_GROUND_Y: number = 0;

const DEFAULT_STANCE_TOLERANCE: number = 0.02;

/*
 * The humanoid legs, named from the shared chain table so the ground-IK pass
 * and the retarget contact pass cannot disagree about which bones a leg is.
 */
const DEFAULT_LEGS: readonly IAutoMovieFootLeg[] =
  AutoMovieEngineHumanoidLegChains.map(
    (chain: (readonly IAutoMoviePlantChain[])[number]): IAutoMovieFootLeg => ({
      foot: chain.effector,
      upper: chain.upper,
      lower: chain.lower,
    }),
  );

/*
 * Prepare a rig's legs, which read a frame's joints with every pinned leg
 * re-solved onto its target: planted legs get their chain fit's articulation,
 * everything else is carried through unchanged.
 */
function preparePlantedJoints(
  skeleton: IAutoMovieSkeleton,
  legs: readonly IAutoMovieFootLeg[],
  topology: IAutoMovieSkeletonTopology,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
  poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
): (
  pose: IAutoMoviePose,
  targets: readonly (IAutoMovieVector3 | undefined)[],
  referencePose?: IAutoMoviePose,
) => IAutoMovieJointPose[] {
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    poseResolution?.jointAxes ??
    AutoMovieEngineKinematics.skeletonJointAxes(skeleton, jointAxes);
  const chains: readonly IPlantedLeg[] = legs.map(
    (leg: IAutoMovieFootLeg): IPlantedLeg => {
      const chain: IAutoMoviePlantChain = {
        effector: leg.foot,
        upper: leg.upper,
        lower: leg.lower,
      };
      const source: Pick<
        IAutoMovieFitChainToTargetProps,
        "skeleton" | "chain" | "topology" | "jointAxes" | "restFrames"
      > = { skeleton, chain, topology, jointAxes: axes, restFrames };
      const place: (pose: IAutoMoviePose) => IAutoMoviePreparedChainPlant | null =
        AutoMovieEngineMotionPlanting.prepareChainPlant(source, poseResolution);
      const fixed: AutoMovieEngineMotionPlanting.IChainConstants | null =
        AutoMovieEngineMotionPlanting.prepareChainConstants(source);
      return {
        index: AutoMovieEngineBoneIndex[leg.foot],
        chain,
        place: (pose: IAutoMoviePose): IAutoMoviePreparedChainPlant | null => {
          const posed: IAutoMoviePreparedChainPlant | null = place(pose);
          return posed === null || fixed === null
            ? posed
            : { ...posed, rig: fixed.rig };
        },
      };
    },
  );
  return (
    pose: IAutoMoviePose,
    targets: readonly (IAutoMovieVector3 | undefined)[],
    referencePose?: IAutoMoviePose,
  ): IAutoMovieJointPose[] => {
    let joints: IAutoMovieJointPose[] = pose.joints;
    for (const { index, chain, place } of chains) {
      const target: IAutoMovieVector3 | undefined = targets[index];
      if (target === undefined) continue;
      const source: IAutoMoviePose = { ...pose, joints };
      const fitted: IAutoMoviePose = prepareSolveChainFit(
        prepareChainFitWorkspace(
          {
            skeleton,
            pose: source,
            chain,
            topology,
            referencePose,
            jointAxes: axes,
            restFrames,
          },
          undefined,
          poseResolution,
          (): IAutoMoviePreparedChainPlant | null => place(source),
        ),
      )(target).pose;
      joints = fitted.joints;
    }
    return joints;
  };
}

/*
 * One planted leg, its foot's index and its chain.
 */
interface IPlantedLeg {
  index: number;
  chain: IAutoMoviePlantChain;
  place: (pose: IAutoMoviePose) => IAutoMoviePreparedChainPlant | null;
}

/*
 * One chain joint's rig-only members, prepared with the rig.
 */
interface IChainRigJoint {
  /*
   * The skeleton's record of the bone, when it has one.
   */
  record: IAutoMovieBone | undefined;

  /*
   * The bone's domain.
   */
  domain: IAutoMovieJointRotationDomain;

  /*
   * The bone's normalized clinical axes.
   */
  basis: IAutoMovieJointAxes;

  /*
   * The rest frame its composer was prepared on.
   */
  frame: IAutoMovieRestFrame | undefined;

  /*
   * The bone's record composer on that frame.
   */
  compose: (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ) => IAutoMovieQuaternion;

  /*
   * The bone's ROM clamp.
   */
  clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;

  /*
   * The bone's ROM overshoot scorer.
   */
  overshoot: (
    joint: IAutoMovieJointPose,
    rotation?: IAutoMovieQuaternion,
  ) => number;

  /*
   * The bone's rotation-only overshoot scorer, or null.
   */
  rotatedOvershoot: ((rotation: IAutoMovieQuaternion) => number) | null;
}

interface IPrepareChainRigConstantsHingeRangeReadResult {
  min: number;
  max: number;
}

interface IPrepareChainRigConstantsHingeRangeResult {
  min: number;
  max: number;
}

/*
 * Prepare one bone's clinical decomposition, read at its original post-geometry
 * site without a new closure per candidate.
 */
function preparePlantAngles(
  props: Pick<
    IAutoMovieSolvePreparedChainPlantProps,
    "jointAxes" | "restFrames"
  >,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig | undefined,
  bone: AutoMovieHumanoidBone,
  domain: IAutoMovieJointRotationDomain,
): (rotation: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles {
  return rig === undefined
    ? AutoMovieEngineKinematics.prepareDecomposeJointRotation(
        props.jointAxes?.[bone],
        props.restFrames?.[bone],
        domain,
      )
    : AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
        rig.jointBasis(bone, "decomposeJointRotation axes"),
        props.restFrames?.[bone],
        domain,
      );
}
