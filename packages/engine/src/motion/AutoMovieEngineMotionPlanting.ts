import type {
  AutoMovieClinicalAxis,
  IAutoMovieBone,
  IAutoMovieChainBone,
  IAutoMovieContactMask,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieFootLeg,
  IAutoMovieFootPlant,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieJointRotationFrame,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionSample,
  IAutoMoviePinStanceTargets,
  IAutoMoviePlantChain,
  IAutoMoviePlantStanceFeet,
  IAutoMoviePlantedFeet,
  IAutoMoviePose,
  IAutoMoviePrepareChainConstants,
  IAutoMoviePrepareChainRigConstants,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieRekeyPlantedFeet,
  IAutoMovieResolvePreparedChainEffectorResolvedPreparedEffectorProps,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSkeletonTopology,
  IAutoMovieSolvePreparedChainPlantProps,
  IAutoMovieSolvedChainPlant,
  IAutoMovieTimedGround,
  IAutoMovieTwoBoneArticulation,
} from "@automovie/interface";
import { AutoMovieHumanoidBone } from "@automovie/interface";
import { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineHumanoidJointAxes } from "../kinematics/AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKinematicsChains } from "../kinematics/AutoMovieEngineKinematicsChains";
import { AutoMovieEngineKinematicsJointRotation } from "../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineSwingTwistRange } from "../kinematics/AutoMovieEngineSwingTwistRange";
import { prepareHingedArmSpan } from "../kinematics/internal/prepareHingedArmSpan";
import { AutoMovieEngineJointRomScan } from "../rom/internal/AutoMovieEngineJointRomScan";
import { AutoMovieEngineSpace } from "../space/AutoMovieEngineSpace";
import { AutoMovieEngineHumanoidLegChains } from "./AutoMovieEngineHumanoidLegChains";
import { AutoMovieEngineMotionDistalTwist } from "./AutoMovieEngineMotionDistalTwist";
import { AutoMovieEngineMotionJointProjection } from "./AutoMovieEngineMotionJointProjection";
import type { AutoMovieEngineMotionKinematics } from "./AutoMovieEngineMotionKinematics";
import { AutoMovieEngineDefaultJointAxes } from "../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";
import { STATIC_SUPPORT_HEIGHT_EPSILON } from "./constants/STATIC_SUPPORT_HEIGHT_EPSILON";
import { prepareChainFitWorkspace } from "./internal/prepareChainFitWorkspace";
import { resolveBoneMap } from "./internal/resolveBoneMap";
import { resolveChainEffectorBaseRotation } from "./internal/resolveChainEffectorBaseRotation";
import { resolvePreparedChainLower } from "./internal/resolvePreparedChainLower";
import { sampleStanceTimes } from "./internal/sampleStanceTimes";
import { solveChainFit } from "./internal/solveChainFit";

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
   * Classify each resolved effector sample as stance when its model-frame Y is at
   * or below sampled ground plus nonnegative tolerance. Missing effectors are
   * false; callback exceptions propagate.
   */
  export function contactMask(props: IAutoMovieContactMask.IProps): boolean[] {
    if (props.tolerance < 0)
      throw new Error("contact tolerance must be non-negative");
    return props.resolved.map(
      (bones: readonly (IContactPoint | undefined)[]): boolean => {
        const p: IAutoMovieVector3 | undefined =
          bones[AutoMovieEngineBoneIndex[props.effector]]?.worldPosition;
        if (p === undefined) return false;
        const height: number = props.groundAt(p.x, p.z);
        return p.y <= height + props.tolerance;
      },
    );
  }

  /**
   * Group each leg's stance into inclusive runs and assign one fixed model-frame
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
  export function pinStanceTargets(
    props: IAutoMoviePinStanceTargets.IProps,
  ): IAutoMoviePinStanceTargets.IResult {
    if (props.support !== undefined)
      return pinTimedStanceTargets(props, props.support);
    const {
      legs,
      resolved,
      times,
      groundAt,
      tolerance,
    }: IAutoMoviePinStanceTargets.IProps = props;
    const plants: IAutoMovieFootPlant[] = [];
    const targets: (IAutoMovieVector3 | undefined)[][] = times.map(
      (): undefined[] => [],
    );

    for (const leg of legs) {
      const foot: number = AutoMovieEngineBoneIndex[leg.foot];
      const contact: boolean[] = AutoMovieEngineMotionPlanting.contactMask({
        effector: leg.foot,
        resolved,
        groundAt,
        tolerance,
      });
      for (const run of stanceRuns(contact)) {
        const startFoot: IAutoMovieVector3 = resolved[run.start]![foot]!.worldPosition;
        const carried: IAutoMovieVector3 | undefined =
          run.start === 0 ? props.openingTargets?.[foot] : undefined;
        const target: IAutoMovieVector3 =
          carried === undefined
            ? {
                x: startFoot.x,
                y: groundAt(startFoot.x, startFoot.z),
                z: startFoot.z,
              }
            : { ...carried };
        for (let f: number = run.start; f <= run.end; ++f)
          targets[f]![foot] = target;
        // The sample before a run is in swing by construction, so the step into
        // the run's first sample is the foot's approach to the ground.
        const swing: IAutoMovieVector3 | undefined =
          run.start === 0
            ? undefined
            : resolved[run.start - 1]![foot]?.worldPosition;
        plants.push({
          foot: leg.foot,
          start: times[run.start]!,
          end: times[run.end]!,
          position: target,
          ...(swing === undefined
            ? {}
            : {
                touchdown: stepVelocity(
                  swing,
                  startFoot,
                  times[run.start]! - times[run.start - 1]!,
                ),
              }),
        });
      }
    }

    return { plants, targets };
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

  /**
   * Sample admitted motion on a fixed clock plus any authored support boundaries.
   * Detect finite model-frame stance contacts, pin each run and fit targeted leg
   * chains under the same clinical mappings and rig ROM. Unreachable or
   * constrained pins retain the best allowed pose and may leave residual contact
   * error. Opening plants resume authoritative targets during opening stance.
   */
  export function plantStanceFeet(
    props: IPlantStanceFeetProps,
  ): IAutoMoviePlantedFeet {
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
        legs
          .map((leg: IAutoMovieFootLeg): AutoMovieHumanoidBone => leg.foot)
          .filter((foot, at, feet): boolean => feet.indexOf(foot) === at),
      );
    const support: IAutoMovieTimedGround | undefined = props.support;
    const times: number[] = sampleStanceTimes(
      props.motion.duration,
      props.sampleRate,
      support?.boundaries,
    );
    const poses: IAutoMovieMotionSample[] = times.map(
      (time: number): IAutoMovieMotionSample =>
        AutoMovieEngineMotionSampling.sampleMotion(props.motion, time),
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
        ): IAutoMovieResolvedBones => {
          if (demand === undefined)
            return resolveBoneMap(
              props.skeleton,
              sampled.pose,
              topology,
              props.jointAxes,
              props.restFrames,
            );
          return demand.map(sampled.pose);
        },
      );

    const openingTargets: (IAutoMovieVector3 | undefined)[] = [];
    for (const plant of props.openingPlants ?? [])
      openingTargets[AutoMovieEngineBoneIndex[plant.foot]] = plant.position;

    // A stance run per leg pinned to its start contact; per-frame solve targets.
    const { plants, targets }: IAutoMoviePinStanceTargets.IResult =
      AutoMovieEngineMotionPlanting.pinStanceTargets({
        legs,
        resolved,
        times,
        groundAt,
        support,
        tolerance,
        openingTargets,
      });

    const keyframes: IAutoMovieKeyframe[] =
      AutoMovieEngineMotionPlanting.rekeyPlantedFeet({
        skeleton: props.skeleton,
        topology,
        times,
        poses,
        legs,
        targets,
        jointAxes: props.jointAxes,
        restFrames: props.restFrames,
        poseResolution: props.poseResolution,
      });

    return AutoMovieEngineMotionPlanting.assemblePlantedFeet(
      props.motion,
      keyframes,
      plants,
    );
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
   * Emit one corrected keyframe per admitted parallel time/pose/target sample
   * using the same unchanged skeleton topology as stance detection. Only targeted
   * leg chains are fitted; roots, expressions and other joints persist, while the
   * prior corrected pose ranks equally accurate bend choices.
   */
  export function rekeyPlantedFeet(
    props: IRekeyPlantedFeetProps,
  ): IAutoMovieKeyframe[] {
    const topology: IAutoMovieSkeletonTopology = props.topology;
    const keyframes: IAutoMovieKeyframe[] = [];
    let prior: IAutoMoviePose | undefined;
    props.times.forEach((time: number, index: number): void => {
      const sampled: IAutoMovieMotionSample = props.poses[index]!;
      const pose: IAutoMoviePose = {
        skeleton: sampled.pose.skeleton,
        root: sampled.pose.root,
        joints: plantedJoints(
          props.skeleton,
          sampled.pose,
          props.legs,
          props.targets[index]!,
          topology,
          prior,
          props.jointAxes,
          props.restFrames,
          props.poseResolution,
        ),
      };
      keyframes.push({
        time,
        pose,
        expression: sampled.expression,
        easing: "linear",
        bezier: null,
      });
      prior = pose;
    });
    return keyframes;
  }

  /** Constants prepared once for a rig and reused under any parent pose. */
  export type IChainConstants = IAutoMoviePrepareChainConstants.IConstants;

  /** Pose-dependent preparation of a reachable two-bone chain. */
  export function prepareChainPlant(
    props: Pick<
      IAutoMovieFitChainToTargetProps,
      "skeleton" | "pose" | "chain" | "topology" | "jointAxes" | "restFrames"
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
    const resolved: IAutoMovieResolvedBones =
      poseResolution === undefined
        ? resolveBoneMap(
            props.skeleton,
            zeroed,
            props.topology,
            props.jointAxes,
            props.restFrames,
          )
        : poseResolution.resolveMap(
            zeroed,
            [chain.upper, chain.lower, chain.effector],
          );
    const upper: IAutoMovieResolvedBone | undefined =
      resolved[AutoMovieEngineBoneIndex[chain.upper]];
    const lower: IAutoMovieResolvedBone | undefined =
      resolved[AutoMovieEngineBoneIndex[chain.lower]];
    const effector: IAutoMovieResolvedBone | undefined =
      resolved[AutoMovieEngineBoneIndex[chain.effector]];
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
        poseResolution,
      );
    return {
      chain,
      upper,
      lower,
      upperDomain: {
        bone: chain.upper,
        constraint: AutoMovieEngineKinematics.getConstraint(
          chain.upper,
          props.skeleton.bones.find(
            (bone: IAutoMovieBone): boolean => bone.bone === chain.upper,
          )?.constraint ?? null,
        ),
      },
      lowerDomain: {
        bone: chain.lower,
        constraint: AutoMovieEngineKinematics.getConstraint(
          chain.lower,
          props.skeleton.bones.find(
            (bone: IAutoMovieBone): boolean => bone.bone === chain.lower,
          )?.constraint ?? null,
        ),
      },
      end: effector.worldPosition,
      hinge: AutoMovieEngineQuaternion.rotateVector(
        lower.worldRotation,
        AutoMovieEngineKinematics.normalizeJointAxes(
          props.jointAxes?.[chain.lower] ?? AutoMovieEngineDefaultJointAxes,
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
  }

  /**
   * What a parent-child two-bone chain's articulation-free frames depend on in
   * the rig alone, read once for a rig and placed under any pose by
   * `placeChainPlant`.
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
   * there, and a chain placed from those constants (`placeChainPlant`) carries it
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
    ): IAutoMovieJointRotationDomain {
      return fixed !== null && bone === props.chain.upper
        ? fixed.upperDomain
        : fixed !== null && bone === props.chain.lower
          ? fixed.lowerDomain
          : {
              bone,
              constraint: AutoMovieEngineKinematics.getConstraint(
                bone,
                recordOf(bone)?.constraint ?? null,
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
      const domain: IAutoMovieJointRotationDomain = domainOf(bone);
      const frame: IAutoMovieRestFrame | undefined = props.restFrames?.[bone];
      return {
        bone,
        record,
        domain,
        basis: basisOf(bone, "jointToQuaternion axes"),
        frame,
        compose:
          AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
            basisOf(bone, "jointToQuaternion axes"),
            frame,
          ),
        clamp: AutoMovieEngineKinematics.clampJointToSkeletonResolved(
          bone,
          record,
          (): IAutoMovieJointRotationFrame | undefined =>
            rangeOf(bone, domain, clampAxes[bone]),
        ),
        overshoot: AutoMovieEngineKinematics.prepareJointRomOvershoot(
          bone,
          domain.constraint,
        ),
        rotatedOvershoot:
          AutoMovieEngineJointRomScan.prepareRotatedJointRomScan(
            bone,
            domain.constraint,
          ),
      };
    }
    const joints: IChainRigJoint[] = [
      props.chain.upper,
      props.chain.lower,
      props.chain.effector,
    ].map(prepareJoint);
    function jointOf(bone: AutoMovieHumanoidBone): IChainRigJoint {
      return (
        joints.find(
          (candidate: IChainRigJoint): boolean => candidate.bone === bone,
        ) ?? prepareJoint(bone)
      );
    }

    const effectorRest: IAutoMovieQuaternion =
      fixed?.effectorBaseRotation ??
      jointOf(props.chain.effector).record?.rest.rotation ??
      AutoMovieEngineQuaternion.identity();
    const effector: IChainRigJoint = jointOf(props.chain.effector);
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
      jointOf(props.chain.upper).domain,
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
      basis: (
        bone: AutoMovieHumanoidBone,
        path: string,
      ): IAutoMovieJointAxes =>
        joints.some(
          (candidate: IChainRigJoint): boolean => candidate.bone === bone,
        )
          ? jointOf(bone).basis
          : basisOf(bone, path),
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
      jointBasis: (
        bone: AutoMovieHumanoidBone,
        path: string,
      ): IAutoMovieJointAxes =>
        joints.some(
          (candidate: IChainRigJoint): boolean => candidate.bone === bone,
        )
          ? jointOf(bone).basis
          : basisOf(bone, path),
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
   * A chain's articulation-free frames under a pose, from the rig's constants
   * (`prepareChainConstants`) and the world frame of the chain root's parent in
   * that pose: what `prepareChainPlant` reads by forward kinematics of the whole
   * pose with the chain's two joints left out, composed here from the one frame
   * that depends on the pose. The placed chain carries the constants' rig-only
   * fit readers (`IPreparedChainPlant.rig`).
   * @param constants The chain's rig constants.
   * @param parent The world frame of the chain root's parent in the pose (the
   * pose's root transform for a chain hung from the root), model metres.
   * @returns The prepared chain, as `prepareChainPlant` returns it.
   */
  export function placeChainPlant(
    constants: IChainConstants,
    parent: IPlaceChainPlantParent,
  ): IAutoMoviePreparedChainPlant {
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
  }

  /**
   * Solve one prepared two-bone chain for a model-metre target and bend normal.
   * Return null when analytic articulation is unavailable; otherwise decompose
   * upper and lower rotations through the same prepared clinical domains used by
   * residual FK. An optional rig context must belong to these exact unchanged
   * axes, rest frames, skeleton and source preparation; it shares basis
   * admission, not a solve. A supplied target must be the actual
   * twoBoneChainArticulation.prepare source's target reader for these exact
   * unchanged resolved frames and point; it shares completed geometric
   * preparation, never a candidate articulation.
   */
  export function solvePreparedChainPlant(
    props: IAutoMovieSolvePreparedChainPlantProps,
    rig?: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
    target?: AutoMovieEngineKinematicsChains.ITwoBonePreparedTarget,
  ): IAutoMovieSolvedChainPlant | null {
    const { chain, upper, lower }: IAutoMoviePreparedChainPlant =
      props.prepared;

    const articulation: IAutoMovieTwoBoneArticulation | null =
      target === undefined
        ? AutoMovieEngineKinematicsChains.twoBoneChainArticulation({
            upper,
            lower,
            end: props.prepared.end,
            target: props.target,
            bendNormal: props.bendNormal,
          })
        : target.solve(props.bendNormal);
    if (articulation === null) return null;

    return {
      hinge: props.prepared.hinge,
      upper: {
        bone: chain.upper,
        ...plantAngles(
          props,
          rig,
          chain.upper,
          articulation.upper,
          props.prepared.upperDomain,
        ),
      },
      lower: {
        bone: chain.lower,
        ...plantAngles(
          props,
          rig,
          chain.lower,
          articulation.lower,
          props.prepared.lowerDomain,
        ),
      },
    };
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

/*
 * Contact classification observes position only; full FK frames remain valid
 * inputs.
 */
type IContactPoint =
  | IAutoMovieResolvedBone
  | Pick<IAutoMovieResolvedBone, "worldPosition">;

/*
 * Track each contacting foot on the scope clock and reuse a pin while its
 * surface remains eligible.
 */
function pinTimedStanceTargets(
  props: IAutoMoviePinStanceTargets.IProps,
  support: NonNullable<IAutoMoviePinStanceTargets.IProps["support"]>,
): IAutoMoviePinStanceTargets.IResult {
  const plants: IAutoMovieFootPlant[] = [];
  const targets: (IAutoMovieVector3 | undefined)[][] = props.times.map(
    (): undefined[] => [],
  );
  const { boundaries } = support;
  for (const { foot } of props.legs) {
    const index: number = AutoMovieEngineBoneIndex[foot];
    let active: IAutoMovieFootPlant | null = null;
    // The previous sample's foot while it was in swing, or undefined while it
    // was in stance or unsampled: only a run entered from swing touches down.
    let swing: IAutoMovieVector3 | undefined;
    props.times.forEach((time: number, i: number): void => {
      const point: IAutoMovieVector3 | undefined =
        props.resolved[i]![index]?.worldPosition;
      const height: number | null =
        point === undefined ? null : support.at(time, point, "foot");

      if (
        point === undefined ||
        height === null ||
        point.y > height + props.tolerance
      ) {
        active = null;
        swing = point;
        return;
      }
      if (active !== null && boundaries.includes(time)) {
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
          i === 0 ? props.openingTargets?.[index] : undefined;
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
                  time - props.times[i - 1]!,
                ),
              }),
        };
        plants.push(active);
      }
      swing = undefined;
      active.end = time;
      targets[i]![index] = active.position;
    });
  }
  return { plants, targets };
}

/*
 * The foot's mean velocity over one sample step, from its swing sample to its
 * first stance sample.
 */
function stepVelocity(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  seconds: number,
): IAutoMovieVector3 {
  return {
    x: (to.x - from.x) / seconds,
    y: (to.y - from.y) / seconds,
    z: (to.z - from.z) / seconds,
  };
}

/*
 * Contiguous `true` runs of a contact mask, as inclusive frame ranges.
 */
function stanceRuns(contact: readonly boolean[]): Array<IStanceRunsResultItem> {
  const runs: Array<IStanceRunsRun> = [];
  let start: number = -1;
  contact.forEach((inContact: boolean, index: number): void => {
    if (inContact && start === -1) start = index;
    else if (!inContact && start !== -1) {
      runs.push({ start, end: index - 1 });
      start = -1;
    }
  });
  if (start !== -1) runs.push({ start, end: contact.length - 1 });
  return runs;
}

interface IStanceRunsResultItem {
  start: number;
  end: number;
}

interface IStanceRunsRun {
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
 * The frame's joints with every pinned leg re-solved onto its target: planted
 * legs get their solveChainFit articulation, everything else is
 * carried through unchanged.
 */
function plantedJoints(
  skeleton: IAutoMovieSkeleton,
  pose: IAutoMoviePose,
  legs: readonly IAutoMovieFootLeg[],
  targets: readonly (IAutoMovieVector3 | undefined)[],
  topology: IAutoMovieSkeletonTopology,
  referencePose?: IAutoMoviePose,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
  poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
): IAutoMovieJointPose[] {
  let joints: IAutoMovieJointPose[] = pose.joints;
  for (const leg of legs) {
    const target: IAutoMovieVector3 | undefined = targets[AutoMovieEngineBoneIndex[leg.foot]];
    if (target === undefined) continue;
    const fitted: IAutoMoviePose = solveChainFit(
      prepareChainFitWorkspace(
        {
          skeleton,
          pose: { ...pose, joints },
          chain: { effector: leg.foot, upper: leg.upper, lower: leg.lower },
          topology,
          referencePose,
          jointAxes,
          restFrames,
        },
        undefined,
        poseResolution,
      ),
      target,
    ).pose;
    joints = fitted.joints;
  }
  return joints;
}

/*
 * One chain joint's rig-only members, prepared with the rig.
 */
interface IChainRigJoint {
  /*
   * The joint's bone.
   */
  bone: AutoMovieHumanoidBone;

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
 * Keep each clinical decomposition at its original post-geometry site without a
 * new closure per candidate.
 */
function plantAngles(
  props: IAutoMovieSolvePreparedChainPlantProps,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig | undefined,
  bone: AutoMovieHumanoidBone,
  rotation: IAutoMovieQuaternion,
  domain: IAutoMovieJointRotationDomain,
): IAutoMovieResolvedJointAngles {
  return rig === undefined
    ? AutoMovieEngineKinematics.decomposeJointRotation(
        rotation,
        props.jointAxes?.[bone],
        props.restFrames?.[bone],
        domain,
      )
    : AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
        rotation,
        rig.jointBasis(bone, "decomposeJointRotation axes"),
        props.restFrames?.[bone],
        domain,
      );
}
