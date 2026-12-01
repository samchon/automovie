import type {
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
  IAutoMovieRestFrame,
  IAutoMovieSeededChainFit,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSolvedChainPlant,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKinematicsJointRotation } from "../kinematics/AutoMovieEngineKinematicsJointRotation";
import {
  fitChainToTargetMotionKinematics,
} from "./internal/fitChainToTargetMotionKinematics";
import {
  fitHingedChainAtMotionKinematics,
} from "./internal/fitHingedChainAtMotionKinematics";
import {
  fitHingedChainCandidateMotionKinematics,
} from "./internal/fitHingedChainCandidateMotionKinematics";
import {
  readHingedChainSeedMotionKinematics,
} from "./internal/readHingedChainSeedMotionKinematics";
import type { IAutoMovieEngineChainContinuationObserver } from "./IAutoMovieEngineChainContinuationObserver";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineClinicalAngle } from "../rom/internal/AutoMovieEngineClinicalAngle";
import {
  getConstraintKinematics,
} from "../rom/internal/getConstraintKinematics";
import { AutoMovieEngineMotionDistalTwist } from "./AutoMovieEngineMotionDistalTwist";
import { AutoMovieEngineMotionJointProjection } from "./AutoMovieEngineMotionJointProjection";
import { basisOf } from "./internal/basisOf";
import { bindChainFitOptions } from "./internal/bindChainFitOptions";
import { continueHingedOrientation } from "./internal/continueHingedOrientation";
import type { prepareChainFit } from "./internal/prepareChainFit";
import { prepareChainFitSource } from "./internal/prepareChainFitSource";
import { prepareChainFitWorkspace } from "./internal/prepareChainFitWorkspace";
import { solveChainContinuation } from "./internal/solveChainContinuation";
import { solveChainFit } from "./internal/solveChainFit";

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
   * A chain prepared for several independent targets in model metres.
   *
   * Keep the rig, topology, source and reference poses, mappings and callbacks
   * unchanged while it is in use. Results borrow the source root and unrelated
   * joints, so keep those unchanged too. It holds no target and no answer of an
   * earlier one: `solveSeededChainFit` fits one target and
   * `solveContinuedChainFit` continues a curve to one.
   */
  export interface ISeededChainFitWorkspace {
    /** The prepared source: its request, rest geometry and rig. */
    readonly chain: prepareChainFit.IWorkspace;

    /** The placer of the source's prescribed swivels. */
    readonly placer: IHingedChainPlacer;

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

  /** A source prepared once for changing fit options (`bindSeededChainFit`). */
  export interface ISeededChainFitPreparedSource {
    /** The prepared chain every set of options shares. */
    readonly chain: prepareChainFit.IWorkspace;

    /** The source pose's frames, when the caller holds them. */
    readonly readAuthored: ISeededChainReadAuthored | undefined;

    /** The pose-resolution reader every set of options shares. */
    readonly resolution: ISeededChainFitPoseResolution;

    /** The rig's immutable pose reader, when the caller holds one. */
    readonly poseResolution: ISeededChainFitSkeletonResolution | undefined;
  }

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
    return fitChainToTargetMotionKinematics(props);
  }

  /** Fit a chain and retain its seed, branch, swivel and planted result. */
  export function fitSeededChainToTarget(
    input: IAutoMovieFitChainToTargetProps,
  ): IAutoMovieSeededChainFit {
    const { target, ...source }: IAutoMovieFitChainToTargetProps = input;
    return solveChainFit(prepareChainFitWorkspace(source), target);
  }

  /** Prepare repeated targets for an unchanged source request. */
  export function prepareSeededChainFit(
    source: Omit<IAutoMovieFitChainToTargetProps, "target">,
    readAuthored?: ISeededChainReadAuthored,
    resolution: ISeededChainFitPoseResolution = AutoMovieEngineKinematics.preparePoseResolution(),
    poseResolution?: ISeededChainFitSkeletonResolution,
    plant?: ISeededChainPlantReader,
  ): ISeededChainFitWorkspace {
    return prepareChainFitWorkspace(
      source,
      readAuthored,
      resolution,
      poseResolution,
      plant,
    );
  }

  /**
   * Fit one target of a prepared chain.
   *
   * The target is in model metres and starts from the workspace's own pose,
   * whatever was fitted before. Keep its coordinates unchanged until the fit
   * returns.
   *
   * @param workspace The prepared chain.
   * @param target Where the effector should reach, model metres.
   * @param near A seed to continue for this target only, in place of the
   *   source's own. A prescribed seed is placed in closed form where that
   *   placement reaches the target within range and clear of the obstruction,
   *   and refined from otherwise; it wins over the source's.
   * @param incumbent A seed that only starts a swept fit's bounded search and
   *   never changes its answer; ignored with `near`.
   * @param capture Reads the oriented effector while the fit has it.
   */
  export function solveSeededChainFit(
    workspace: ISeededChainFitWorkspace,
    target: IAutoMovieVector3,
    near?: IAutoMovieSwivelNear,
    incumbent?: IAutoMovieSwivelSeed,
    capture?: IChainEffectorReading,
  ): IAutoMovieSeededChainFit {
    return solveChainFit(workspace, target, near, incumbent, capture);
  }

  /**
   * Continue a smooth curve of fits to one target of a prepared chain.
   *
   * The curve's owner supplies the branch and swivel to continue, with a
   * positive tolerance in degrees, and checks the result's effector turn, pole
   * side, range, contacts and branch itself. A two-axis effector first tries
   * its exact orientation roots, then the seed is refined; where neither
   * reaches the target, or the seed is out of range, the whole fit runs cold.
   *
   * @param workspace The prepared chain.
   * @param target Where the effector should reach, model metres.
   * @param near The branch and swivel to continue.
   * @param observe Reports which attempts ran; it never changes the answer.
   */
  export function solveContinuedChainFit(
    workspace: ISeededChainFitWorkspace,
    target: IAutoMovieVector3,
    near: IAutoMovieSwivelNear,
    observe?: IAutoMovieEngineChainContinuationObserver,
  ): IAutoMovieSeededChainFit {
    return solveChainContinuation(workspace, target, near, observe);
  }

  /** Prepare a reusable source for changing fit options and targets. */
  export function prepareSeededChainFitSource(
    source: ISeededChainFitSource,
    readAuthored?: ISeededChainReadAuthored,
    resolution: ISeededChainFitPoseResolution = AutoMovieEngineKinematics.preparePoseResolution(),
    poseResolution?: ISeededChainFitSkeletonResolution,
  ): ISeededChainFitPreparedSource {
    return prepareChainFitSource(
      source,
      readAuthored,
      resolution,
      poseResolution,
    );
  }

  /** Prepare one set of fit options over a prepared source. */
  export function bindSeededChainFit(
    source: ISeededChainFitPreparedSource,
    options: ISeededChainFitOptions,
  ): ISeededChainFitWorkspace {
    return bindChainFitOptions(source, options);
  }

  /** Read producer-owned orientation-root provenance from one exact fit result. */
  export function seededChainFitOrientationRoot(
    result: IAutoMovieSeededChainFit & IOrientationRooted,
  ): IOrientationRoot | undefined {
    return continueHingedOrientation.root(result);
  }

  /** Place a hinged chain at a prescribed swivel and branch without searching. */
  export function fitHingedChainAt(
    props: IAutoMovieFitChainToTargetProps,
    swivel: number,
    branch: number,
  ): IHingedChainPlacement | null {
    return fitHingedChainAtMotionKinematics.place(props, swivel, branch);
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
    return fitHingedChainAtMotionKinematics.prepare(source);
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
    return fitHingedChainAtMotionKinematics.free(props, swivel, branch);
  }

  /** Read the swivel seed of a posed hinged chain. */
  export function readHingedChainSeed(
    props: IAutoMovieFitChainToTargetProps,
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ): IAutoMovieSwivelSeed | null {
    return readHingedChainSeedMotionKinematics(props, upper, lower);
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
          constraint: getConstraintKinematics(effector, effectorBone?.constraint ?? null),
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

    // Everything the fixed source gives is prepared here, once: the lower
    // composer, the effector's fixed readings and, without a rig, the held
    // world rotation and its inverse.
    const lowerRotation: AutoMovieEngineKinematicsJointRotation.IComposer =
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        lowerBasis,
        lowerFrame,
      );
    const preparedEffector: AutoMovieEngineMotionDistalTwist.IPrepared =
      rig?.distalTwist() ??
      AutoMovieEngineMotionDistalTwist.prepare({
        effectorRest: rest,
        effectorBasis,
        effectorFrame,
      });
    const heldRotation: IAutoMovieQuaternion | undefined =
      rig === undefined
        ? AutoMovieEngineQuaternion.multiply(
            rest,
            AutoMovieEngineKinematicsJointRotation.jointToQuaternionOnBasis(
              held,
              effectorBasis,
              effectorFrame,
            ),
          )
        : undefined;
    const heldInverse: IAutoMovieQuaternion | undefined =
      heldRotation === undefined
        ? undefined
        : AutoMovieEngineQuaternion.inverse(heldRotation);

    /*
     * The held world rotation: the rig's own, or the one prepared above.
     */
    function readHeldRotation(): IAutoMovieQuaternion {
      return rig === undefined ? heldRotation! : rig.heldRotation();
    }

    /*
     * The held rotation's inverse: the rig's own, or the one prepared above.
     */
    function readHeldInverse(): IAutoMovieQuaternion {
      return rig === undefined ? heldInverse! : rig.heldRotationInverse();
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
      const joint: IAutoMovieJointPose = {
        bone: props.chain.lower,
        ...AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
          lower,
          lowerBasis,
          lowerFrame,
          prepared.lowerDomain,
        ),
      };
      const clamped: IAutoMovieQuaternion | undefined =
        lowerBasis.twistPlacement === "distal"
          ? undefined
          : lowerRotation(clampLower({ ...joint }));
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
            preparedEffector,
            readArticulated: (): IAutoMovieQuaternion => lowerRotation(joint),
            readUntwisted: (): IAutoMovieQuaternion =>
              lowerRotation({
                ...joint,
                twist: AutoMovieEngineClinicalAngle.toClinicalAngle(
                  0,
                  lowerFrame?.twist,
                ),
              }),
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
    return fitHingedChainCandidateMotionKinematics(
      props,
      prepared,
      axes,
      rotation,
      rig,
    );
  }
}
