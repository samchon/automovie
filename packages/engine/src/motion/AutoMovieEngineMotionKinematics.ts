import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMoviePrepareChainFit,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieSeededChainFit,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSolvedChainPlant,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { fitChainToTarget as fitChainToTargetImplementation } from "./internal/fitChainToTarget";
import { fitHingedChainAt as fitHingedChainAtImplementation } from "./internal/fitHingedChainAt";
import { fitHingedChainCandidate as fitHingedChainCandidateImplementation } from "./internal/fitHingedChainCandidate";
import { fitSeededChainToTarget as fitSeededChainToTargetImplementation } from "./internal/fitSeededChainToTarget";
import { readHingedChainSeed as readHingedChainSeedImplementation } from "./internal/readHingedChainSeed";
import type { IAutoMovieEngineChainContinuationObserver } from "./IAutoMovieEngineChainContinuationObserver";
import { decomposeJointRotationOnBasis } from "../kinematics/internal/decomposeJointRotationOnBasis";
import { jointToQuaternionOnBasis } from "../kinematics/internal/jointToQuaternionOnBasis";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineClinicalAngle } from "../rom/internal/AutoMovieEngineClinicalAngle";
import { getConstraint } from "../rom/internal/getConstraint";
import { AutoMovieEngineMotionDistalTwist } from "./AutoMovieEngineMotionDistalTwist";
import { AutoMovieEngineMotionJointProjection } from "./AutoMovieEngineMotionJointProjection";
import { basisOf } from "./internal/basisOf";

/** Public articulated-chain fitting operations for Auto Movie Engine Motion. */
export namespace AutoMovieEngineMotionKinematics {
  /**
   * Reads the admitted lower prefix and final projected orientation immediately.
   */
  export type IChainEffectorReading = (
    rotation: IAutoMovieQuaternion,
    position: () => IAutoMovieVector3,
  ) => void;

  /**
   * A uniquely admitted root return carries its facts.
   */
  export interface IOrientationRooted {
    /**
     * Set by the continuation on the one result it admits.
     */
    rooted?: IOrientationRoot;
  }

  /**
   * Actual local uniqueness and work facts; no trajectory or goal is certified.
   */
  export interface IOrientationRoot {
    /**
     * Selected hinge branch of this actual result.
     */
    readonly branch: number;
    /**
     * Selected swivel in degrees, including its original zero sign.
     */
    readonly swivel: number;
    /**
     * Finite isolated roots proposed over the full swivel turn.
     */
    readonly proposals: number;
    /**
     * In-bracket roots actually sent through physical verification.
     */
    readonly trials: number;
    /**
     * Physically admitted in-bracket candidates; always one for an issued read.
     */
    readonly accepted: number;
  }

  /**
   * A chain placed at a swivel.
   */
  export interface IHingedChainPlacement extends IAutoMovieSeededChainFit {
    /**
     * How far the target lies beyond the branch's legal shell, metres.
     */
    shortfall: number;

    /**
     * Whether the range of motion moved a joint off the swivel's own pose.
     */
    clamped: boolean;

    /**
     * The request's obstruction read at the swivel's own mid and end joints
     * (`IAutoMovieFitChainToTargetProps.obstruction`); 0 without one, positive
     * where the chain passes through what the fit keeps clear of.
     */
    blocked: number;
  }

  /**
   * A chain's joint angles at a swivel before the range of motion applies:
   * Tolani, Goswami and Badler's theta_1 to theta_7 (2000, sections 3.2.3 and
   * 3.2.4), clinical degrees, the end joint's three read as one spherical joint
   * on its own basis.
   */
  export interface IHingedChainFreeFit {
    /**
     * The root joint (theta_1 to theta_3).
     */
    upper: IAutoMovieJointPose;

    /**
     * The mid joint, its hinge only (theta_4).
     */
    lower: IAutoMovieJointPose;

    /**
     * The end joint relative to the hinge-only mid bone (theta_5 to theta_7),
     * its twist the distal twist the mid bone takes on a limb that twists
     * distally; null without a requested effector rotation.
     */
    effector: IAutoMovieJointPose | null;

    /**
     * Both Euler charts of the root and the end joint (Tolani, Goswami and
     * Badler 2000, section 3.3: two families of solutions for each, so four
     * combinations), each read without a range: the principal and the
     * alternate, in that order.
     */
    charts: IHingedChainCharts;
  }

  /**
   * A joint's two Euler readings: the principal chart, then the alternate.
   */
  export type IHingedChainJointCharts = readonly [
    IAutoMovieJointPose,
    IAutoMovieJointPose,
  ];

  /**
   * The root's and the end joint's two Euler readings.
   */
  export interface IHingedChainCharts {
    /**
     * The root joint's (theta_1 to theta_3).
     */
    upper: IHingedChainJointCharts;

    /**
     * The end joint's (theta_5 to theta_7); null without an effector rotation.
     */
    effector: IHingedChainJointCharts | null;
  }

  /**
   * A fit operation's borrowed source dependencies and exact chain-frame
   * reader. Keep the rig, topology, source/reference poses, mappings and
   * callback dependencies unchanged for this workspace's lifetime. Results
   * borrow the source root and unrelated joints, which must also remain
   * unchanged while the workspace is in use. Release the workspace when that
   * operation ends.
   *
   * States input stability, borrowed result members, caller-owned lifetime and
   * the two operations' frames. Fixed source dependencies admit several
   * independent model-metre targets without making the previous answer a new
   * source or continuation seed. The contact re-aim consumer needs only another
   * fit and its actual reached rotation; internal preparation and lazy caches
   * stay private. fit keeps its source's fixed cold/near policy. Explicit
   * continued accepts a deterministic curve owner's candidate seed; it does not
   * certify the cold global winner, curve continuity or current final
   * orientation/contact.
   */
  export interface ISeededChainFitWorkspace {
    /**
     * Fit one target using the original source pose and unchanged search
     * policy. Keep that target's coordinate record unchanged until the fit
     * returns. An optional `near` replaces the source's cold/near mode for this
     * target only: the fit continues that seed (a later contact re-aim pass
     * continuing its first pass's answer for a target millimetres away). A
     * prescribed seed (`IAutoMovieSwivelNear.prescribed`) is placed in closed
     * form where that placement reaches the target within range and clear of
     * the obstruction, and refined from otherwise; this call's prescribed
     * `near` wins over the source's, so a re-aim pass keeps the swivel its
     * first pass settled on. An optional `incumbent` (ignored with `near`) is a
     * seed the caller holds for this swept fit: it only starts the bounded
     * sweep's stop (`IAutoMovieFitChainToTargetProps.incumbent`), so the answer
     * is the swept fit's either way.
     *
     * States model-metre input, fixed source/search meaning and the per-target
     * continuation. Signature only; prepare owns the fit composition. No body
     * is declared here. The signature performs no solve. The producer documents
     * shared preparation and unchanged candidate work. The producer owns
     * invariant sharing. The signature acquires nothing.
     */
    fit(
      target: IAutoMovieVector3,
      near?: IAutoMovieSwivelNear,
      incumbent?: IAutoMovieSwivelSeed,
      capture?: IChainEffectorReading,
    ): IAutoMovieSeededChainFit;

    /**
     * Evaluate an explicit continuous-curve candidate at the current target.
     * The curve owner supplies a deterministic branch/swivel with positive
     * degree-valued bracket tolerance and verifies current final effector
     * orientation, pole side, ROM, contacts/clearance and branch events.
     * Eligible native two-axis orientation roots first receive actual
     * post-clamp point, rotation, ROM and pole checks. Unsupported or failed
     * roots retain near fitting, whose actual post-clamp shell must pass the
     * ordinary bend residual gate; otherwise the complete cold fit runs on this
     * same source. The original source/root still receives actual ordered
     * admission. An explicit rig uses an empty FK demand; a raw source keeps
     * full authored FK. Only the unchanged fixed source may share successful
     * admission. Invalid seed numbers also decline the candidate and run cold.
     * No last query is retained and no global cold-score equivalence is
     * promised. An optional observer reports actual orientation-root
     * trials/acceptance and near/cold attempts; its events never control
     * physical admission.
     */
    continued(
      target: IAutoMovieVector3,
      near: IAutoMovieSwivelNear,
      observe?: IAutoMovieEngineChainContinuationObserver,
    ): IAutoMovieSeededChainFit;

    /**
     * Read a fit result's actual effector rotation in the same resolved model
     * frame. The pose must be this workspace's result, with its root, ancestors
     * and intermediate joints unchanged; a result with null preparation uses
     * full FK.
     *
     * States actual rotation, fit-result admission and unchanged non-chain
     * dependencies. Signature only; prepare delegates to the chain-frame
     * reader. No body is declared here. The signature computes no frame. The
     * producer documents the joint scan and constant-size FK. The producer owns
     * prepared-frame reuse. The signature acquires nothing.
     */
    rotation(pose: IAutoMoviePose): IAutoMovieQuaternion;

    /**
     * Actual joint centre and rotation after projection, in the same model
     * frame as fit targets.
     */
    effector(pose: IAutoMoviePose): IAutoMovieChainBone;
  }

  /**
   * Fixed rig, original pose, chain and clinical mappings of a synchronous goal
   * search.
   */
  export type ISeededChainFitSource = Pick<
    IAutoMovieFitChainToTargetProps,
    "skeleton" | "pose" | "chain" | "topology" | "jointAxes" | "restFrames"
  >;

  /**
   * Live goal/search fields; target points remain the bound workspace's fit
   * input.
   */
  export type ISeededChainFitOptions = Omit<
    IAutoMovieFitChainToTargetProps,
    keyof ISeededChainFitSource | "target"
  >;

  /** Authored frame reader admitted by a seeded fit workspace. */
  export type ISeededChainReadAuthored = () => ReadonlyMap<
    AutoMovieHumanoidBone,
    IAutoMovieResolvedBone
  >;

  /** Optional chain-plant preparation used by a seeded fit workspace. */
  export type ISeededChainPlantReader =
    () => IAutoMoviePreparedChainPlant | null;

  /** Scorer for the displayed effector rotation of a hinged candidate. */
  export type IHingedRotationError = (
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
    preparedAbove?: IAutoMovieQuaternion,
  ) => number;

  /** Pose-resolution reader shared across one unchanged chain fit source. */
  export type ISeededChainFitPoseResolution = IAutoMoviePoseResolution;

  /** Immutable skeleton-pose reader for the source rig and topology. */
  export type ISeededChainFitSkeletonResolution =
    IAutoMovieSkeletonPoseResolution.IRig;

  /**
   * The interface contract (`IAutoMoviePrepareChainFit.IRig`).
   */
  export type IHingedChainFitRig = IAutoMoviePrepareChainFit.IRig;

  /** Fit a reachable two-bone chain to a model-frame target under effective ROM. */
  export function fitChainToTarget(
    props: IAutoMovieFitChainToTargetProps,
  ): IAutoMoviePose {
    return fitChainToTargetImplementation(props);
  }

  /** Fit a chain and retain its seed, branch, swivel and planted result. */
  export function fitSeededChainToTarget(
    input: IAutoMovieFitChainToTargetProps,
  ): IAutoMovieSeededChainFit {
    return fitSeededChainToTargetImplementation.fit(input);
  }

  /** Prepare repeated targets for an unchanged source request. */
  export function prepareSeededChainFit(
    source: Omit<IAutoMovieFitChainToTargetProps, "target">,
    readAuthored?: ISeededChainReadAuthored,
    resolution: ISeededChainFitPoseResolution = AutoMovieEngineKinematics.preparePoseResolution(),
    poseResolution?: ISeededChainFitSkeletonResolution,
    plant?: ISeededChainPlantReader,
  ): ISeededChainFitWorkspace {
    return fitSeededChainToTargetImplementation.prepare(
      source,
      readAuthored,
      resolution,
      poseResolution,
      plant,
    );
  }

  /** Prepare a reusable source for changing fit options and targets. */
  export function prepareSeededChainFitSource(
    source: ISeededChainFitSource,
    readAuthored?: ISeededChainReadAuthored,
    resolution: ISeededChainFitPoseResolution = AutoMovieEngineKinematics.preparePoseResolution(),
    poseResolution?: ISeededChainFitSkeletonResolution,
  ): (options: ISeededChainFitOptions) => ISeededChainFitWorkspace {
    return fitSeededChainToTargetImplementation.prepareSource(
      source,
      readAuthored,
      resolution,
      poseResolution,
    );
  }

  /** Read producer-owned orientation-root provenance from one exact fit result. */
  export function seededChainFitOrientationRoot(
    result: IAutoMovieSeededChainFit & IOrientationRooted,
  ): IOrientationRoot | undefined {
    return fitSeededChainToTargetImplementation.orientationRoot(result);
  }

  /** Place a hinged chain at a prescribed swivel and branch without searching. */
  export function fitHingedChainAt(
    props: IAutoMovieFitChainToTargetProps,
    swivel: number,
    branch: number,
  ): IHingedChainPlacement | null {
    return fitHingedChainAtImplementation.place(props, swivel, branch);
  }

  /**
   * Prepare one unchanged source for hinged-chain placements and readings at
   * any target, building the chain's rig setup once.
   *
   * Each `place` or `free` of the result equals `fitHingedChainAt` or
   * `fitHingedChainAtFree` of the same request to the bit, for every request
   * that shares the source's rig, pose, chain, topology, clinical tables,
   * reference, bend hint and effector rotation and differs only in its target,
   * `near` or `obstruction`. The setup (the chain's rig constants, clinical
   * domains and articulation-free frames under the source pose) is built at the
   * first call and each call evaluates only its target's swivel chain, as
   * pinocchio builds its model once and writes only its data per query. Keep
   * the source's fields unchanged while the result is in use; it reads no clock
   * and keeps no answer of an earlier call.
   *
   * @param source The fit request every call shares; its target is not read.
   * @returns The prepared placer.
   */
  export function prepareHingedChainAt(
    source: IAutoMovieFitChainToTargetProps,
  ): IHingedChainPlacer {
    return fitHingedChainAtImplementation.prepare(source);
  }

  /**
   * A source prepared for placements at any target (`prepare`).
   */
  export interface IHingedChainPlacer {
    /**
     * `place` of a request sharing the source's fields.
     */
    place(
      props: IAutoMovieFitChainToTargetProps,
      swivel: number,
      branch: number,
    ): IHingedChainPlacement | null;

    /**
     * `free` of a request sharing the source's fields.
     */
    free(
      props: IAutoMovieFitChainToTargetProps,
      swivel: number,
      branch: number,
    ): IHingedChainFreeFit | null;
  }

  /** Read hinged-chain angles and charts at a swivel without placement. */
  export function fitHingedChainAtFree(
    props: IAutoMovieFitChainToTargetProps,
    swivel: number,
    branch: number,
  ): IHingedChainFreeFit | null {
    return fitHingedChainAtImplementation.free(props, swivel, branch);
  }

  /** Read the swivel seed of a posed hinged chain. */
  export function readHingedChainSeed(
    props: IAutoMovieFitChainToTargetProps,
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ): IAutoMovieSwivelSeed | null {
    return readHingedChainSeedImplementation(props, upper, lower);
  }

  /** Score one hinged candidate's displayed effector-rotation error. */
  export function fitHingedRotationError(
    props: IAutoMovieFitChainToTargetProps,
    prepared: IAutoMoviePreparedChainPlant,
    axes: IAutoMovieJointAxes,
    rotation: IAutoMovieQuaternion,
    rig?: IHingedChainFitRig,
  ): IHingedRotationError {
    const effector: AutoMovieHumanoidBone = props.chain.effector;
    const effectorBone: IAutoMovieBone | undefined =
      rig === undefined
        ? props.skeleton.bones.find(
            (bone: IAutoMovieBone): boolean => bone.bone === effector,
          )
        : rig.bone(effector);
    const rest: IAutoMovieQuaternion = prepared.effectorBaseRotation;
    const lowerBasis: IAutoMovieJointAxes =
      rig?.basis(props.chain.lower, "decomposeJointRotation axes") ??
      basisOf(
        props.skeleton.bones.find(
          (bone: IAutoMovieBone): boolean => bone.bone === props.chain.lower,
        )?.axes ?? axes,
      );
    const effectorBasis: IAutoMovieJointAxes =
      rig?.basis(effector, "decomposeJointRotation axes") ??
      basisOf(effectorBone?.axes ?? props.jointAxes?.[effector]);
    const wanted: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.normalize(rotation);
    const lowerFrame: IAutoMovieRestFrame | undefined =
      props.restFrames?.[props.chain.lower];
    const effectorFrame: IAutoMovieRestFrame | undefined =
      props.restFrames?.[effector];
    let held: IAutoMovieJointPose = rig?.held() ?? {
      bone: effector,
      flexion: null,
      abduction: null,
      twist: null,
    };
    if (rig === undefined)
      for (const joint of props.pose.joints)
        if (joint.bone === effector) held = joint;
    const clampLower: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
      rig?.clamp(props.chain.lower) ??
      AutoMovieEngineKinematics.clampJointToSkeletonOf(
        props.chain.lower,
        props.skeleton,
      );
    const clampEffector: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
      rig?.clamp(effector) ??
      AutoMovieEngineKinematics.clampJointToSkeletonOf(effector, props.skeleton);
    const project: IAutoMoviePrepareJointRotationProjection.IProjector =
      rig?.effectorProjection() ??
      AutoMovieEngineMotionJointProjection.prepare({
        domain: {
          bone: effector,
          constraint: getConstraint(effector, effectorBone?.constraint ?? null),
        },
        basis: effectorBasis,
        frame: effectorFrame,
        clamp: clampEffector,
      });
    const restInverse: IAutoMovieQuaternion =
      rig?.effectorRestInverse() ?? AutoMovieEngineQuaternion.inverse(rest);
    const clamps: NonNullable<AutoMovieEngineMotionDistalTwist.IProps["clamps"]> =
      {
        lower: clampLower,
        effector: clampEffector,
      };

    // Own the successful scalar snapshot, so reused caller records can change
    // between queries and a failed conversion cannot mark old data as current.
    let lowerComponents: readonly [number, number, number, number] | undefined;
    let lowerJoint: IAutoMovieJointPose | undefined;
    let clamped: IAutoMovieQuaternion | undefined;
    let heldRotation: IAutoMovieQuaternion | undefined;
    let heldInverse: IAutoMovieQuaternion | undefined;
    let composeLower:
      | (( joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>, ) => IAutoMovieQuaternion)
      | undefined;
    let preparedEffector: AutoMovieEngineMotionDistalTwist.IPrepared | undefined;

    /*
     * Share pure lower-axis factors only inside this target's scorer.
     */
    const lowerRotation: ( joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>, ) => IAutoMovieQuaternion = (
      joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
    ): IAutoMovieQuaternion => {
      composeLower ??= jointToQuaternionOnBasis.prepare(lowerBasis, lowerFrame);
      return composeLower(joint);
    };

    /*
     * Prepare lazy raw readers once for this immutable lower record.
     */
    function prepareLowerReadings(
      joint: IAutoMovieJointPose,
    ): Pick<
      AutoMovieEngineMotionDistalTwist.IProps,
      "readArticulated" | "readUntwisted"
    > {
      let articulated: IAutoMovieQuaternion | undefined;
      let untwisted: IAutoMovieQuaternion | undefined;
      return {
        readArticulated: (): IAutoMovieQuaternion => {
          if (articulated === undefined) articulated = lowerRotation(joint);
          return articulated;
        },
        readUntwisted: (): IAutoMovieQuaternion => {
          if (untwisted === undefined)
            untwisted = lowerRotation({
              ...joint,
              twist: AutoMovieEngineClinicalAngle.toClinicalAngle(
                0,
                lowerFrame?.twist,
              ),
            });
          return untwisted;
        },
      };
    }
    let lowerReadings: Pick< AutoMovieEngineMotionDistalTwist.IProps, "readArticulated" | "readUntwisted" > | undefined;

    /*
     * Read source-only held rotation at the solver's original first-use site.
     */
    function readHeldRotation(): IAutoMovieQuaternion {
      if (rig !== undefined) return rig.heldRotation();
      if (heldRotation === undefined)
        heldRotation = AutoMovieEngineQuaternion.multiply(
          rest,
          jointToQuaternionOnBasis.run(held, effectorBasis, effectorFrame),
        );
      return heldRotation;
    }

    /*
     * The actual held raw was read first; share only its unchanged inverse.
     */
    function readHeldInverse(raw: IAutoMovieQuaternion): IAutoMovieQuaternion {
      if (rig !== undefined) return rig.heldRotationInverse();
      if (heldInverse === undefined)
        heldInverse = AutoMovieEngineQuaternion.inverse(raw);
      return heldInverse;
    }
    return (
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      preparedAbove?: IAutoMovieQuaternion,
    ): number => {
      const above: IAutoMovieQuaternion =
        preparedAbove ??
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(prepared.upper.worldRotation, upper),
          prepared.lowerRotation,
        );
      const x: number = lower.x;
      const y: number = lower.y;
      const z: number = lower.z;
      const w: number = lower.w;
      if (
        lowerJoint === undefined ||
        lowerComponents === undefined ||
        !Object.is(lowerComponents[0], x) ||
        !Object.is(lowerComponents[1], y) ||
        !Object.is(lowerComponents[2], z) ||
        !Object.is(lowerComponents[3], w)
      ) {
        const angles: IAutoMovieResolvedJointAngles =
          decomposeJointRotationOnBasis.run(
            lower,
            lowerBasis,
            lowerFrame,
            prepared.lowerDomain,
          );
        const admitted: IAutoMovieJointPose = {
          bone: props.chain.lower,
          ...angles,
        };
        const nextClamped: IAutoMovieQuaternion | undefined =
          lowerBasis.twistPlacement === "distal"
            ? undefined
            : lowerRotation(clampLower({ ...admitted }));
        lowerJoint = admitted;
        lowerReadings = undefined;
        clamped = nextClamped;
        lowerComponents = [x, y, z, w];
      }
      const joint: IAutoMovieJointPose = lowerJoint;
      let projected: AutoMovieEngineMotionDistalTwist.IProjection | undefined;
      let lowerRotationResult: IAutoMovieQuaternion | undefined = clamped;
      if (lowerRotationResult === undefined) {
        const result: AutoMovieEngineMotionDistalTwist.IResult =
          AutoMovieEngineMotionDistalTwist.withProjection({
            joint,
            effector: held,
            above,
            lowerBasis,
            lowerFrame,
            effectorRest: rest,
            effectorRestInverse: restInverse,
            effectorBasis,
            effectorFrame,
            rotation,
            skeleton: props.skeleton,
            ...(props.near?.twist === undefined
              ? {}
              : { reference: props.near.twist }),
            clamps,
            projectEffector: project,
            projectEffectorWithQuaternion: project.withQuaternion,
            composeLower: lowerRotation,
            preparedEffector: (preparedEffector ??=
              rig?.distalTwist() ??
              AutoMovieEngineMotionDistalTwist.prepare({
                effectorRest: rest,
                effectorBasis,
                effectorFrame,
              })),
            ...(lowerReadings ??= prepareLowerReadings(joint)),
            readHeldRotation,
            readHeldInverse,
          });
        lowerRotationResult = lowerRotation(result.joint);
        projected = result.projection;
      }
      const mid: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        above,
        lowerRotationResult,
      );
      const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          restInverse,
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(mid),
            rotation,
          ),
        ),
      );
      // The selected distal score already projected this exact demand. The
      // actual clamped lower joint is recomposed; reuse only component equality,
      // since it may differ from the raw articulation used by a score.
      const selected: IAutoMovieQuaternion =
        projected !== undefined &&
        Object.is(projected.local.x, local.x) &&
        Object.is(projected.local.y, local.y) &&
        Object.is(projected.local.z, local.z) &&
        Object.is(projected.local.w, local.w)
          ? projected.quaternion
          : project.withQuaternion(local).quaternion;
      const shown: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(mid, rest),
        selected,
      );
      return (
        (AutoMovieEngineQuaternion.angleAfterNormalize(shown, wanted) * 180) /
        Math.PI
      );
    };
  }

  /** Select the best hinged-chain candidate for one prepared fit request. */
  export function fitHingedChainCandidate(
    props: IAutoMovieFitChainToTargetProps,
    prepared: IAutoMoviePreparedChainPlant,
    axes: IAutoMovieJointAxes,
    rotation: IAutoMovieQuaternion | undefined,
    rig: IHingedChainFitRig,
  ): IAutoMovieSolvedChainPlant | null {
    return fitHingedChainCandidateImplementation(
      props,
      prepared,
      axes,
      rotation,
      rig,
    );
  }
}
