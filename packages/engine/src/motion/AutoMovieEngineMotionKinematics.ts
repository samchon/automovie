import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedArticulation,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
  IAutoMoviePose,
  IAutoMoviePrepareChainFit,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieSeededChainFit,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSolvedChainPlant,
  IAutoMovieSwivelArcs,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineDistalEndSwivelReadings } from "../kinematics/AutoMovieEngineDistalEndSwivelReadings";
import type { AutoMovieEngineDistalTwistSwivelRange } from "../kinematics/AutoMovieEngineDistalTwistSwivelRange";
import { AutoMovieEngineHingedArmSwivel } from "../kinematics/AutoMovieEngineHingedArmSwivel";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKinematicsJointRotation } from "../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineSwingTwistRange } from "../kinematics/AutoMovieEngineSwingTwistRange";
import { AutoMovieEngineSwivelArcs } from "../kinematics/AutoMovieEngineSwivelArcs";
import { distalEndSwivelAdmitted } from "../kinematics/internal/distalEndSwivelAdmitted";
import { hingedSwivelAhead } from "../kinematics/internal/hingedSwivelAhead";
import { readsSwingTwistFrame } from "../kinematics/internal/readsSwingTwistFrame";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineRomTolerance } from "../rom/AutoMovieEngineRomTolerance";
import type { IAutoMovieEngineChainContinuationObserver } from "./IAutoMovieEngineChainContinuationObserver";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineClinicalAngle } from "../rom/internal/AutoMovieEngineClinicalAngle";
import { AutoMovieEngineMotionDistalTwist } from "./AutoMovieEngineMotionDistalTwist";
import { AutoMovieEngineMotionJointProjection } from "./AutoMovieEngineMotionJointProjection";
import { basisOf } from "./internal/basisOf";
import { bindChainFitOptions } from "./internal/bindChainFitOptions";
import { continueHingedOrientation } from "./internal/continueHingedOrientation";
import { distalTwistRange } from "./internal/distalTwistRange";
import { fitHingedClosedRoots } from "./internal/fitHingedClosedRoots";
import { hingedChainSide } from "./internal/hingedChainSide";
import { hingedReferenceInterval } from "./internal/hingedReferenceInterval";
import { hingedRotationStart } from "./internal/hingedRotationStart";
import { hingedTwistStart } from "./internal/hingedTwistStart";
import { orientChainEffector } from "./internal/orientChainEffector";
import { posedHingeSwing } from "./internal/posedHingeSwing";
import { prepareChainFit } from "./internal/prepareChainFit";
import { prepareChainFitSource } from "./internal/prepareChainFitSource";
import { prepareChainFitWorkspace } from "./internal/prepareChainFitWorkspace";
import { prepareHingedChainSource } from "./internal/prepareHingedChainSource";
import { readHingeRange } from "./internal/readHingeRange";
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

    /** The rig's immutable pose reader, when the caller holds one. */
    readonly poseResolution: ISeededChainFitSkeletonResolution | undefined;
  }

  /** Authored frame reader admitted by a seeded fit workspace. */
  export type ISeededChainReadAuthored = () => IAutoMovieResolvedBones;

  /** Optional chain-plant preparation used by a seeded fit workspace. */
  export type ISeededChainPlantReader =
    () => IAutoMoviePreparedChainPlant | null;

  /** Scorer for the displayed effector rotation of a hinged candidate. */
  export type IHingedRotationError = (
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
    preparedAbove?: IAutoMovieQuaternion,
  ) => number;

  /** Immutable skeleton-pose reader for the source rig and topology. */
  export type ISeededChainFitSkeletonResolution =
    IAutoMovieSkeletonPoseResolution.IRig;

  /**
   * The interface contract (`IAutoMoviePrepareChainFit.IRig`).
   */
  export type IHingedChainFitRig = IAutoMoviePrepareChainFit.IRig;

  /**
   * Fit a reachable two-bone chain to a model-frame target under the rig's
   * effective ROM, retaining authored non-chain joints: the pose of
   * solveChainFit, for a caller that continues no fit from it.
   */
  export function fitChainToTarget(
    props: IAutoMovieFitChainToTargetProps,
  ): IAutoMoviePose {
    const { target, ...source }: IAutoMovieFitChainToTargetProps = props;
    return solveChainFit(prepareChainFitWorkspace(source), target).pose;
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
    poseResolution?: ISeededChainFitSkeletonResolution,
    plant?: ISeededChainPlantReader,
  ): ISeededChainFitWorkspace {
    return prepareChainFitWorkspace(
      source,
      readAuthored,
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
    poseResolution?: ISeededChainFitSkeletonResolution,
  ): ISeededChainFitPreparedSource {
    return prepareChainFitSource(
      source,
      readAuthored,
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
    return placeHingedChain(
      props,
      prepareHingedChainSource(props)?.at(props.target) ?? null,
      swivel,
      branch,
    );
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
   * domains and articulation-free frames under the source pose) is built here
   * and each call evaluates only its target's swivel chain, as
   * pinocchio builds its model once and writes only its data per query. Keep
   * the source's fields unchanged while the result is in use; it reads no clock
   * and keeps no answer of an earlier call.
   *
   * @param source The fit request every call shares; its target is not read.
   * @param workspace The source's own chain preparation, where a caller has it.
   * @returns The prepared placer.
   */
  export function prepareHingedChainAt(
    source: IAutoMovieFitChainToTargetProps,
    workspace: prepareChainFit.IWorkspace = prepareChainFit(source),
  ): IHingedChainPlacer {
    const prepared: prepareHingedChainSource.ISource | null =
      prepareHingedChainSource(source, workspace);
    function at(
      props: IAutoMovieFitChainToTargetProps,
    ): prepareHingedChainSource.IPrepared | null {
      return prepared === null ? null : prepared.at(props.target);
    }
    return {
      place: (
        props: IAutoMovieFitChainToTargetProps,
        swivel: number,
        branch: number,
      ): AutoMovieEngineMotionKinematics.IHingedChainPlacement | null =>
        placeHingedChain(props, at(props), swivel, branch),
      free: (
        props: IAutoMovieFitChainToTargetProps,
        swivel: number,
        branch: number,
      ): AutoMovieEngineMotionKinematics.IHingedChainFreeFit | null =>
        freeHingedChain(props, at(props), swivel, branch),
    };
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

  /**
   * A hinged chain's joint angles at a swivel and bend branch before the range
   * of motion applies, with no placement, clamp or projection: the root's and
   * the mid joint's decomposition of the swivel's pose, as `fitHingedChainAt`
   * decomposes them before its clamp, and, for a requested effector rotation,
   * the end joint's rotation relative to the hinge-only mid bone decomposed on
   * the end joint's clinical basis, as `orientChainEffector` reads that
   * rotation before it splits the twist and projects. These are the angles
   * theta_1 to theta_7 of Tolani, Goswami and Badler 2000 (Graphical Models
   * 62:353, sections 3.2.3 and 3.2.4) at the swivel, the elbow a pure hinge
   * (theta_4) and the wrist's three angles read as one spherical joint, which a
   * caller choosing the swivel and a free turn of the end rotation compares
   * with the joints' ranges (section 3.3, "Joint limits").
   * @param props The fit request: source pose, chain, rig tables and target; an
   * optional effector rotation.
   * @param swivel The swivel, degrees, in the frame `IAutoMovieSwivelNear` and
   * the fit's seeds use.
   * @param branch The bend branch, 0 or 1; clamped to the branches the target
   * has.
   * @returns The angles, clinical degrees; null when the chain is not a hinged
   * two-bone chain or is degenerate.
   */
  export function fitHingedChainAtFree(
    props: IAutoMovieFitChainToTargetProps,
    swivel: number,
    branch: number,
  ): IHingedChainFreeFit | null {
    return freeHingedChain(
      props,
      prepareHingedChainSource(props)?.at(props.target) ?? null,
      swivel,
      branch,
    );
  }

  /**
   * The swivel and bend branch of a posed hinged chain, in the frame the fit's
   * seeds, `IAutoMovieSwivelNear` and `fitHingedChainAt` use.
   *
   * The branch is the one whose hinge articulation is nearest the given mid
   * joint's; the swivel is the root's turn about the root-to-target line past the
   * aim of that branch (`AutoMovieEngineHingedArmSwivel.read`); the twist is the mid joint's
   * own, where it has one. The request's target is the effector's place in the
   * posed chain.
   * @param props The fit request, its target where the posed effector lies.
   * @param upper The posed root joint, clinical degrees.
   * @param lower The posed mid joint, clinical degrees.
   * @returns The seed; null when the chain is not a hinged two-bone chain or is
   * degenerate.
   */
  export function readHingedChainSeed(
    props: IAutoMovieFitChainToTargetProps,
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ): IAutoMovieSwivelSeed | null {
    const at: prepareHingedChainSource.IPrepared | null =
      prepareHingedChainSource(props)?.at(props.target) ?? null;
    if (at === null) return null;
    const root: IAutoMovieQuaternion =
      AutoMovieEngineKinematicsJointRotation.jointToQuaternionOnBasis(
        upper,
        at.upperBasis,
        props.restFrames?.[props.chain.upper],
      );
    const mid: IAutoMovieQuaternion =
      AutoMovieEngineKinematicsJointRotation.jointToQuaternionOnBasis(
        lower,
        at.lowerBasis,
        props.restFrames?.[props.chain.lower],
      );
    let branch: number = 0;
    let nearest: number = Infinity;
    at.branches.forEach(
      (stop: IAutoMovieHingedArmSwivel.IStop, index: number): void => {
        const apart: number = AutoMovieEngineQuaternion.angle(
          AutoMovieEngineHingedArmSwivel.pose(at.chain, stop.theta)(0).lower,
          mid,
        );
        if (apart < nearest) {
          nearest = apart;
          branch = index;
        }
      },
    );
    return {
      swivel: AutoMovieEngineHingedArmSwivel.read(
        at.chain,
        root,
        at.branches[branch]!.theta,
      ),
      branch,
      // The mid joint's distal twist, which a prescribed placement from the
      // seed places again and a fit continued from it keeps the basin of
      // (`IAutoMovieSwivelSeed.twist`).
      ...(typeof lower.twist === "number" ? { twist: lower.twist } : {}),
    };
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
          constraint: AutoMovieEngineKinematics.getConstraint(
            effector,
            effectorBone?.constraint ?? null,
          ),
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

  /**
   * The hinged chain's candidate: `hingedArmArticulation`'s swivel sweep with
   * each candidate decomposed through the prepared clinical domains, scored first
   * by the rig's ROM overshoot plus the request's `obstruction` of the
   * candidate's mid and end joints, and then by one continuous cost: the
   * requested effector rotation's error in degrees (when one is requested), plus
   * two degrees per unit of the mid joint's swing away from the bend hint's side
   * of the root-to-target axis (`1 - cos`; without a hint, the side the posed
   * hinge already bends toward, see `posedHingeSwing`), plus, when the request
   * carries a `referencePose` (a grid-free reference such as the solution at a
   * contact event, never the previous frame, so a pose stays a pure function of
   * time), the degrees the root and mid joints turn away from it, with the
   * clinical effort as a vanishing tie-break. The cost is continuous in the
   * target, so the chosen swivel moves continuously as a target moves and jumps
   * only where two separate minima tie exactly; the reference term then decides
   * the tie toward the reference's side. The weights are provisional, as no
   * source fixes them. Under this continuous cost the cold fit starts in closed
   * form: without a requested rotation at the side term's peak, the pole of
   * two-bone IK (`hingedChainSide.peak`), which alone answers when no reference
   * or obstruction is asked; with one, at the swivel needing the least end-joint
   * articulation (`hingedRotationStart`, or `hingedTwistStart` on a limb whose
   * mid segment twists distally). It searches locally and keeps a legal result
   * whose rotation is met; the full sweep runs otherwise and when the limb has no
   * side. Before either, a requested rotation on a limb without distal twist
   * whose end joint has one immobile axis (an ankle) is answered with no search:
   * such a joint takes the rotation only where the rotation demanded of it reads
   * that axis neutral, at most two swivels a bend branch in closed form
   * (`immobileAxisSwivels`), and the best of them under the same score is the fit
   * when it is legal and the rotation is met. A limb whose mid segment twists
   * distally (an arm) offers one candidate the same way: the swivel nearest the
   * hint's pole that its end joint's box (`distalEndSwivelArcs`) and its mid
   * segment's twist range (`AutoMovieEngineDistalTwistSwivelRange`) both admit, an interval end
   * in closed form (`distalEndSwivelNearest`); with a reference pose, the box's
   * alone, since the reference's turn then ranks beside the hint. Where that
   * candidate does not answer, the sweep is bounded from below by the least the
   * end joint must miss the rotation by at each swivel (`distalEndSwivelMiss`)
   * or, when greater, the least the mid segment's twist range must
   * (`AutoMovieEngineDistalTwistSwivelRange`'s miss), besides the hint's side, so a rotation no
   * swivel lets the wrist take is fitted by scoring only the swivels near the
   * least miss, with the full sweep's choice. One degree of joint turn from the
   * reference counts as much as one degree of effector error (times the request's
   * `referenceWeight`, 1 when omitted), so the reference's side is kept unless a
   * turn buys at least as much accuracy; and the hint's side is worth 2 degrees
   * per unit of `1 - cos` (4 degrees for the opposite side), enough to decide
   * between otherwise equal swivels while never outweighing a visible effector
   * error. A request continuing a nearby fit (`near`) refines that fit's seed
   * instead of sweeping, and the candidate carries the seed it was chosen at. A
   * request whose bend is the place a completed elbow search chose (`placed`)
   * searches locally from that place's pole and answers there when legal,
   * sweeping only where it is not. A request with a `strain` ranks the swivels by
   * task priority instead (Siciliano and Slotine 1991): legality, then the hand's
   * rotation error, two errors in one bucket of the joints' tolerance
   * (`AutoMovieEngineRomTolerance`) being one (a quantisation, so the ranking is transitive and
   * its choice independent of the order candidates are met in; the rotation's
   * certified miss bounds that first key, so swivels whose miss lies in a later
   * bucket are not scored), then the turn from a `referencePose` when one is
   * given (which keeps a stroke's side), else the strain, with no bend hint; the
   * candidate carries the value it was chosen by, so a caller ranking keys by
   * their fits reads one continuous value (Berge's maximum theorem) instead of a
   * measure taken at another search's argmin. Under that ranking a candidate at a
   * swivel where the closed form shows the rotation met (inside the end joint's
   * box arcs, its mid segment's twist inside its range) is ranked in the first
   * bucket without its error being measured; the chosen candidate's error is
   * measured for the value, and a choice whose measured bucket differs from the
   * one it was ranked by is searched again with every error measured. A continued
   * fit tries the closed-form candidates lying by its seed before refining it
   * (`hingedSwivelNear`), on a limb with an immobile end axis the root of that
   * axis nearest its seed, so a knee keeps the side its seed chose (Tolani,
   * Goswami and Badler 2000, section 3.2.4, the feasible swivel nearest the
   * desired one), and a cold fit whose rotation's certified miss exceeds the
   * tolerance at every swivel skips the pole start that could not be accepted. A
   * continued fit starts inside the root's feasible interval overlapping its
   * seed's (`hingedSwivelFeasible`) and the admitted arc overlapping its seed's,
   * and reports an interval's vanishing instead of jumping to another. A cold fit
   * with no obstruction whose root's box refuses every swivel (a hip whose
   * flexion the target takes past its range on the whole swivel circle) has no
   * legal candidate: its least overshoot is searched for from the swivels at
   * which each limit of the box is least violated (`boxLeastSwivels`, Tolani,
   * Goswami and Badler 2000, section 3.2.3), not by the sweep.
   * @param props The fit request, with merged axes.
   * @param prepared The chain's preparation.
   * @param axes The mid bone's axes; its flexion is the hinge.
   * @param rotation A requested effector rotation, ranked before the hint's side
   * when given.
   * @param rig The rig of the same unchanged source workspace, carrying the upper
   * joint's prepared swing region; source-only basis, reference, hinge range
   * and posed swing may be shared, while every candidate score and callback
   * remains target-local.
   * @returns The candidate, or null for a degenerate chain.
   */
  export function fitHingedChainCandidate(
    props: IAutoMovieFitChainToTargetProps,
    prepared: IAutoMoviePreparedChainPlant,
    axes: IAutoMovieJointAxes,
    rotation: IAutoMovieQuaternion | undefined,
    rig: IHingedChainFitRig,
  ): IAutoMovieSolvedChainPlant | null {
    const turn:
      | ((
          upper: IAutoMovieQuaternion,
          lower: IAutoMovieQuaternion,
          preparedAbove?: IAutoMovieQuaternion,
        ) => number)
      | null =
      rotation === undefined
        ? null
        : (
            upper: IAutoMovieQuaternion,
            lower: IAutoMovieQuaternion,
            preparedAbove?: IAutoMovieQuaternion,
          ): number =>
            (erring ??= AutoMovieEngineMotionKinematics.fitHingedRotationError(
              props,
              prepared,
              axes,
              rotation,
              rig,
            ))(upper, lower, preparedAbove);
    // The scorer of the displayed rotation error is prepared by the first
    // candidate measured: a fit its closed roots answer measures none.
    let erring:
      | ((
          upper: IAutoMovieQuaternion,
          lower: IAutoMovieQuaternion,
          preparedAbove?: IAutoMovieQuaternion,
        ) => number)
      | undefined;
    // One candidate's rotation error is read by its exact score and again by
    // the acceptance of the chosen one: the same pure reading of the same
    // candidate record, so it is measured once for this solve.
    const errors: Map<IAutoMovieQuaternion, number> = new Map();
    function measure(
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      above?: IAutoMovieQuaternion,
    ): number {
      let error: number | undefined = errors.get(upper);
      if (error === undefined) {
        error = turn!(upper, lower, above);
        errors.set(upper, error);
      }
      return error;
    }
    const root: IAutoMovieVector3 = prepared.upper.worldPosition;
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      props.target,
      root,
    );
    if (AutoMovieEngineVector3.length(reach) < 1e-9) return null;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(reach);
    function across(p: IAutoMovieVector3): IAutoMovieVector3 {
      const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(p, root);
      return AutoMovieEngineVector3.subtract(
        v,
        AutoMovieEngineVector3.scale(axis, AutoMovieEngineVector3.dot(v, axis)),
      );
    }
    const hint: IAutoMovieVector3 = across(
      props.bend ??
        AutoMovieEngineVector3.subtract(
          root,
          posedHingeSwing(props, prepared, axes),
        ),
    );
    const side: IAutoMovieVector3 | null =
      AutoMovieEngineVector3.length(hint) < 1e-9
        ? null
        : AutoMovieEngineVector3.normalize(hint);

    // The mid joint's offset across the root-to-target axis at a swivel of a
    // branch whose root rotation `upper` gives, read by the side bound and pole.
    const offsetOf =
      (
        upper: (swivel: number) => IAutoMovieQuaternion,
      ): ((swivel: number) => IAutoMovieVector3) =>
      (swivel: number): IAutoMovieVector3 =>
        across(
          AutoMovieEngineVector3.add(
            root,
            AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.multiply(
                prepared.upper.worldRotation,
                upper(swivel),
              ),
              prepared.lowerOffset,
            ),
          ),
        );
    // Each basis is admitted and normalized once for the whole sweep; the
    // candidates differ only in their rotation.
    const upperBasis: IAutoMovieJointAxes = rig.basis(
      props.chain.upper,
      "decomposeJointRotation axes",
    );
    const lowerBasis: IAutoMovieJointAxes = rig.basis(
      props.chain.lower,
      "decomposeJointRotation axes",
    );
    // The overshoot the decomposition's chart choice scored for the angles it
    // returned (`decomposeJointRotationOnBasis.scored`), the root's gate sum
    // where its constraint is ungated.
    const scoredUpper: AutoMovieEngineKinematicsJointRotation.IScore = {
      overshoot: undefined,
    };
    function upperOf(upper: IAutoMovieQuaternion): IAutoMovieJointPose {
      const read: IAutoMovieResolvedJointAngles =
        AutoMovieEngineKinematicsJointRotation.scoreDecomposedJointRotation(
          upper,
          upperBasis,
          props.restFrames?.[props.chain.upper],
          prepared.upperDomain,
          scoredUpper,
        );
      return {
        bone: props.chain.upper,
        flexion: read.flexion,
        abduction: read.abduction,
        twist: read.twist,
      };
    }
    const before: [IAutoMovieQuaternion | null, IAutoMovieQuaternion | null] = [
      rig.reference(props.chain.upper),
      rig.reference(props.chain.lower),
    ];
    const anchor: number = rig.referenceWeight();
    function apart(
      a: IAutoMovieQuaternion,
      b: IAutoMovieQuaternion | null,
    ): number {
      return b === null
        ? 0
        : (AutoMovieEngineQuaternion.angleAfterNormalize(a, b) * 180) / Math.PI;
    }

    // The gate's axes, clinical frame and constraint are fixed for every swivel
    // here.
    const upperOvershoot: (
      joint: IAutoMovieJointPose,
      rotation?: IAutoMovieQuaternion,
    ) => number = rig.overshoot(props.chain.upper);

    // A root gated by swing and twist reads its range on the candidate's own
    // rotation where the angles are decomposed on the range's own basis and
    // rest frame (`readsSwingTwistFrame`), so the scan composes nothing back.
    const upperConstraint: IAutoMovieJointConstraint | null =
      prepared.upperDomain.constraint;
    const upperRange: IAutoMovieJointRotationFrame | undefined =
      upperConstraint === null ||
      upperConstraint.swingTwist === undefined ||
      upperConstraint.swingTwist === null
        ? undefined
        : AutoMovieEngineSwingTwistRange.of(props.chain.upper);
    const upperPrepared: IAutoMovieJointRotationFrame | undefined =
      rig.upperRange;
    const upperRotated: boolean =
      upperRange !== undefined &&
      readsSwingTwistFrame(
        upperBasis,
        props.restFrames?.[props.chain.upper],
        upperRange,
      );
    // Such a root's range reads its rotation alone, so under task priority,
    // which weighs no clinical effort, its angles are needed by the answer
    // alone: a candidate's are not decomposed, the chosen one's are where its
    // record is made. The continuous cost's effort tie-break reads them for
    // every candidate: near an optimum the refinement's neighbours differ by
    // less than a billionth of the most two joints' efforts can be, so no
    // certified band leaves them unread.
    const rotatedOvershoot:
      | ((rotation: IAutoMovieQuaternion) => number)
      | null =
      !upperRotated || props.strain === undefined
        ? null
        : rig.rotatedOvershoot(props.chain.upper);
    const lowerOvershoot: (joint: IAutoMovieJointPose) => number =
      rig.overshoot(props.chain.lower);
    // A sweep's candidates on one bend branch share one mid rotation, the
    // same record, and differ only in the swivel of the root. What depends on
    // the mid rotation alone is read once per record: the same values, read
    // once instead of per candidate.
    let mid: IHingedMid | undefined;
    function midOf(lower: IAutoMovieQuaternion): IHingedMid {
      if (mid !== undefined && mid.rotation === lower) return mid;
      const read: IAutoMovieResolvedJointAngles =
        AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
          lower,
          lowerBasis,
          props.restFrames?.[props.chain.lower],
          prepared.lowerDomain,
        );
      const joint: IAutoMovieJointPose = {
        bone: props.chain.lower,
        flexion: read.flexion,
        abduction: read.abduction,
        twist: read.twist,
      };
      mid = {
        rotation: lower,
        joint,
        overshoot: lowerOvershoot(joint),
        effort: AutoMovieEngineKinematics.clinicalDeviation({
          flexion: joint.flexion ?? 0,
          abduction: joint.abduction ?? 0,
          twist: joint.twist ?? 0,
        }),
        turned: apart(lower, before[1]),
      };
      return mid;
    }
    const range: IFitHingedChainCandidateRange | null = rig.hingeRange(
      (): { min: number; max: number } | null =>
        readHingeRange(props, prepared, axes, lowerBasis),
    );
    // The root angles of the last two candidates decomposed, kept for the
    // answer.
    // answer, each with the overshoot its chart choice scored.
    let latest: IHingedAngles | undefined;
    let earlier: IHingedAngles | undefined;
    function decomposed(upper: IAutoMovieQuaternion): IHingedAngles {
      if (latest?.rotation === upper) return latest;
      if (earlier?.rotation === upper) return earlier;
      const joint: IAutoMovieJointPose = upperOf(upper);
      earlier = latest;
      latest = { rotation: upper, joint, overshoot: scoredUpper.overshoot };
      return latest;
    }
    function anglesOf(upper: IAutoMovieQuaternion): IAutoMovieJointPose {
      return decomposed(upper).joint;
    }
    // The chart choice scores an ungated root by the gate's own sum on the
    // same constraint the root's scorer reads, so that sum is its overshoot.
    const scoredByChart: boolean =
      !upperRotated &&
      rig.domain(props.chain.upper).constraint ===
        prepared.upperDomain.constraint;

    // What a candidate reads besides the hint's side: its root's angles, its
    // mid joint's place, its overshoot, effort and turn from the reference.
    // A root whose range reads its rotation leaves its angles unread unless
    // the caller needs them at once (`full`).
    function reading(
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      full: boolean,
    ): IHingedReading;
    function reading(
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      full: boolean,
      legalOnly: boolean,
    ): IHingedReading | null;
    function reading(
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      full: boolean,
      legalOnly: boolean = false,
    ): IHingedReading | null {
      const angles: IHingedAngles | undefined =
        rotatedOvershoot !== null && !full ? undefined : decomposed(upper);
      const u: IAutoMovieJointPose | undefined = angles?.joint;
      const known: IHingedMid = midOf(lower);

      function jointOvershoot(): number {
        return (
          (u === undefined
            ? rotatedOvershoot!(upper)
            : scoredByChart && angles!.overshoot !== undefined
              ? angles!.overshoot
              : upperOvershoot(u, upperRotated ? upper : undefined)) +
          known.overshoot
        );
      }
      const admitted: number | undefined =
        legalOnly && props.obstruction === undefined
          ? jointOvershoot()
          : undefined;
      if (admitted !== undefined && admitted !== 0) return null;

      // Task priority reads no hint midpoint. A reference also replaces its
      // strain callback, leaving world frames only to rotation or obstruction.
      const needsMid: boolean =
        props.obstruction !== undefined ||
        (strain === undefined && side !== null);
      const needsAbove: boolean =
        props.obstruction !== undefined ||
        turn !== null ||
        (strain !== undefined && props.referencePose === undefined);
      const turnedUpper: IAutoMovieQuaternion | undefined =
        needsMid || needsAbove
          ? AutoMovieEngineQuaternion.multiply(
              prepared.upper.worldRotation,
              upper,
            )
          : undefined;
      const above: IAutoMovieQuaternion | undefined = needsAbove
        ? AutoMovieEngineQuaternion.multiply(
            turnedUpper!,
            prepared.lowerRotation,
          )
        : undefined;
      const lowerWorld: IAutoMovieQuaternion | undefined =
        props.obstruction === undefined
          ? undefined
          : AutoMovieEngineQuaternion.multiply(above!, lower);
      const mid: IAutoMovieVector3 | undefined = needsMid
        ? AutoMovieEngineVector3.add(
            root,
            AutoMovieEngineQuaternion.rotateVector(
              turnedUpper!,
              prepared.lowerOffset,
            ),
          )
        : undefined;
      const blocked: number =
        props.obstruction === undefined
          ? 0
          : props.obstruction(
              mid!,
              AutoMovieEngineVector3.add(
                mid!,
                AutoMovieEngineQuaternion.rotateVector(
                  lowerWorld!,
                  prepared.effectorOffset,
                ),
              ),
            );
      // Angles are left unread only under task priority, whose effort is 0;
      // the effort is `clinicalDeviation`'s sum, read off the record.
      let effort: number = 0;
      if (strain === undefined) {
        const f: number = u!.flexion ?? 0;
        const a: number = u!.abduction ?? 0;
        const t: number = u!.twist ?? 0;
        effort = f * f + a * a + t * t + known.effort;
      }
      // A fresh record, which its readers take apart at once: one the
      // compiler can keep in registers, where a shared record refilled each
      // candidate cost the fits of the punch and rod scenes time.
      return {
        joint: u,
        mid,
        above,
        lowerWorld,
        effort,
        overshoot: (admitted ?? jointOvershoot()) + blocked,
        turned:
          strain === undefined
            ? anchor * (apart(upper, before[0]) + known.turned)
            : 0,
        midTurn: known.turned,
      };
    }
    // With a strain the swivels are ranked by task priority (Siciliano and
    // Slotine 1991): legality, then the hand's rotation error, errors in one
    // bucket of the joints' tolerance (`AutoMovieEngineRomTolerance`) being one, then the strain; the
    // bend hint's side plays no part.
    const strain:
      | ((
          upper: IAutoMovieQuaternion,
          lower: IAutoMovieQuaternion,
          lowerWorld: IAutoMovieQuaternion,
        ) => number)
      | undefined = props.strain;
    // Where the mid segment points in the requested rotation's frame at a
    // swivel of a branch (`AutoMovieEngineDistalEndSwivelReadings`), read by the closed-form
    // candidate and by the sweep's bound alike.
    const along: IAutoMovieVector3 | null = ((): IAutoMovieVector3 | null => {
      const length: number = AutoMovieEngineVector3.length(
        prepared.effectorOffset,
      );
      return length > 1e-12
        ? AutoMovieEngineVector3.scale(prepared.effectorOffset, 1 / length)
        : null;
    })();
    function pointing(
      posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
    ): AutoMovieEngineDistalEndSwivelReadings.IProps {
      const end: IHingedEnd = (ended ??= hingedEnd(props, rig));
      const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        AutoMovieEngineQuaternion.normalize(rotation!),
      );
      return {
        basis: end.basis,
        frame: end.frame,
        constraint: end.constraint,
        axis: AutoMovieEngineQuaternion.rotateVector(end.restInverse, along!),
        direction: (swivel: number): IAutoMovieVector3 => {
          const at: ReturnType<
            (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult
          > = posed(swivel);
          return AutoMovieEngineQuaternion.rotateVector(
            back,
            AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.multiply(
                  AutoMovieEngineQuaternion.multiply(
                    prepared.upper.worldRotation,
                    at.upper,
                  ),
                  prepared.lowerRotation,
                ),
                at.lower,
              ),
              along!,
            ),
          );
        },
      };
    }
    // Whether the hand's rotation error has a closed-form lower bound: a
    // requested rotation on a limb whose mid segment twists distally about
    // the line to its end, so that no twist moves where the segment points
    // (the bound's premise; a twist axis off that line by an angle would move
    // the direction by up to twice it).
    const missed: boolean =
      turn !== null &&
      rotation !== undefined &&
      along !== null &&
      lowerBasis.twistPlacement === "distal" &&
      Math.abs(
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.normalize(lowerBasis.twist),
          along,
        ),
      ) >
        1 - 1e-9;
    let ended: IHingedEnd | undefined;
    // The arc the chosen swivel's requested rotation is admitted in, whether
    // the arc a continued seed was admitted in vanished, and whether it
    // vanished because no swivel at all takes the rotation
    // (`IAutoMovieSwivelSeed`), read once for the answer.
    let admittedArc: IAutoMovieSwivelArcs.IArc | null = null;
    let feasibleArc: IAutoMovieSwivelArcs.IArc | null = null;
    let vanished: boolean = false;
    let unreached: boolean = false;

    // The swivels of a branch at which the requested rotation reads the end
    // joint's immobile axis neutral (`immobileAxisSwivels`): the closed-form
    // candidates of a cold fit and the start of a continued one.
    function immobileRoots(
      posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
    ): number[] | null {
      const end: IHingedEnd = (ended ??= hingedEnd(props, rig));
      return AutoMovieEngineKinematics.immobileAxisSwivels({
        basis: end.basis,
        frame: end.frame,
        constraint: end.constraint,
        rotation: (swivel: number): IAutoMovieQuaternion => {
          const at: ReturnType<
            (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult
          > = posed(swivel);
          return AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              end.restInverse,
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.inverse(
                  AutoMovieEngineQuaternion.multiply(
                    AutoMovieEngineQuaternion.multiply(
                      AutoMovieEngineQuaternion.multiply(
                        prepared.upper.worldRotation,
                        at.upper,
                      ),
                      prepared.lowerRotation,
                    ),
                    at.lower,
                  ),
                ),
                rotation!,
              ),
            ),
          );
        },
      });
    }

    // A branch's arcs of swivels the end joint's box refuses, kept `INSIDE`
    // the box (`distalEndSwivelArcs`): read once a branch by the closed-form
    // candidate, the continued fit's start and the shown test alike. Null
    // where the mid segment has no direction.
    const arced: Map<object, IFitHingedChainCandidateArcedEntry> = new Map();
    function arcsOf(
      posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
    ): IAutoMovieSwivelArcs.IArc[] | "all" | null {
      if (along === null) return null;
      let known: IFitHingedChainCandidateKnown | undefined = arced.get(posed);
      if (known === undefined) {
        known = {
          arcs: AutoMovieEngineKinematics.distalEndSwivelArcs({
            ...pointing(posed),
            margin: -INSIDE_SWIVEL,
          }),
        };
        arced.set(posed, known);
      }
      return known.arcs;
    }

    // A branch's twist-range reading (`distalTwistRange`), read once a branch
    // by the closed-form candidate and by the sweep's bound alike.
    const twists: Map<object, IFitHingedChainCandidateTwistsEntry> = new Map();
    function twisting(
      posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
    ): AutoMovieEngineDistalTwistSwivelRange.IRange | null {
      let known: IFitHingedChainCandidateKnownShape | undefined =
        twists.get(posed);
      if (known === undefined) {
        const end: IHingedEnd = (ended ??= hingedEnd(props, rig));
        known = {
          range: distalTwistRange({
            prepared,
            axis: lowerBasis.twist,
            frame: props.restFrames?.[props.chain.lower]?.twist,
            flexion: end.basis.flexion,
            fixed: rig.distalTwist(),
            posed,
            rotation: rotation!,
          }),
        };
        twists.set(posed, known);
      }
      return known.range;
    }

    // The twist range's own lower bound of the rotation's miss on a branch;
    // null when either joint's analysis does not apply. Read only where
    // `missed` holds, so the mid segment's twist axis lies along it.
    function twistMiss(
      posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
    ): ((low: number, high: number) => number) | null {
      const range: AutoMovieEngineDistalTwistSwivelRange.IRange | null =
        twisting(posed);
      if (range === null) return null;
      const read: AutoMovieEngineDistalEndSwivelReadings.IReadings | null =
        AutoMovieEngineDistalEndSwivelReadings.of(pointing(posed));
      if (read === null) return null;
      // The rectangle's sense: the end joint's rest carries its twist axis
      // onto the mid segment's direction or its opposite (`read.sense`), and
      // the mid segment's own twist axis runs along that direction or
      // against it.
      const forward: 1 | -1 =
        AutoMovieEngineVector3.dot(lowerBasis.twist, along!) > 0 ? 1 : -1;
      return range.miss(
        read.abduction ?? [-90, 90],
        read.sense === forward ? 1 : -1,
      );
    }

    // A branch's certified lower bound of the rotation's miss, read once a
    // branch by the sweep's bound and by the pole start's certificate alike.
    // The miss is bounded twice, by what the end joint's box cannot take of
    // where the mid segment points (`distalEndSwivelMiss`) and by what the mid
    // segment's twist range cannot take of the twist left to it
    // (`AutoMovieEngineDistalTwistSwivelRange`'s miss): a rotation no swivel meets fails one
    // or the other at every swivel, and the greater of two lower bounds is one.
    const misses: Map<object, IFitHingedChainCandidateMissesEntry> = new Map();
    function missOf(
      posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
    ): ((low: number, high: number) => number) | null {
      let known: IFitHingedChainCandidateKnownKnown | undefined =
        misses.get(posed);
      if (known === undefined) {
        const boxed: ((low: number, high: number) => number) | null =
          AutoMovieEngineKinematics.distalEndSwivelMiss(pointing(posed));
        const twisted: ((low: number, high: number) => number) | null =
          boxed === null ? null : twistMiss(posed);
        known = {
          miss:
            boxed === null || twisted === null
              ? boxed
              : (low: number, high: number): number =>
                  Math.max(boxed(low, high), twisted(low, high)),
        };
        misses.set(posed, known);
      }
      return known.miss;
    }

    // Whether the two end joints show the requested rotation at a swivel of a
    // branch, in closed form: the swivel lies outside every arc the end joint's
    // box refuses, with `INSIDE` to spare (`distalEndSwivelArcs`), and the twist
    // the rotation leaves the mid segment exists and lies inside its range
    // (`AutoMovieEngineDistalTwistSwivelRange.admits`). That twist is then one of the roots
    // `solveDistalTwist` reads among its candidates, and the end joint's
    // demand at it lies inside its box, which its projection returns as it is:
    // the measured error is rounding, in the first bucket of any tolerance.
    // Null where either analysis does not apply; read once a branch.
    const shows: Map<object, IFitHingedChainCandidateShowsEntry> = new Map();
    function shown(
      posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
      swivel: number,
    ): boolean {
      let known: IFitHingedChainCandidateKnownKnownShape | undefined =
        shows.get(posed);
      if (known === undefined) {
        const arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null = arcsOf(posed);
        const twist: AutoMovieEngineDistalTwistSwivelRange.IRange | null =
          arcs === null || arcs === "all" ? null : twisting(posed);
        known = {
          test:
            arcs === null || arcs === "all" || twist === null
              ? null
              : (at: number): boolean => {
                  const turned: number = at - 360 * Math.floor(at / 360);
                  return (
                    !arcs.some(
                      (arc: { from: number; to: number }): boolean =>
                        arc.from <= turned && turned <= arc.to,
                    ) && twist.admits(at)
                  );
                },
        };
        shows.set(posed, known);
      }
      return known.test !== null && known.test(swivel);
    }

    // Under task priority with a requested rotation, the first key is the
    // bucket of the rotation's error, so a candidate the closed form shows to
    // meet the rotation needs no measured error to be ranked: its bucket is
    // the first. The chosen candidate's error is measured below, and a choice
    // whose measured bucket is not the one it was ranked by is searched again
    // with every error measured.
    const anchored: boolean =
      strain === undefined &&
      anchor > 0 &&
      (before[0] !== null || before[1] !== null);
    const certifying: boolean = strain !== undefined && turn !== null && missed;
    // The root's feasible swivels on a branch (`hingedSwivelFeasible`): the
    // intervals its limits leave, in closed form, the frame its overshoot
    // reads it in without a rig.
    function feasibleOf(
      posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
    ): IAutoMovieSwivelArcs.IArc[] | "all" {
      return AutoMovieEngineKinematics.hingedSwivelFeasible({
        basis: upperBasis,
        frame: props.restFrames?.[props.chain.upper],
        constraint: prepared.upperDomain.constraint,
        joint:
          upperPrepared ?? AutoMovieEngineSwingTwistRange.of(props.chain.upper),
        rotation: (swivel: number): IAutoMovieQuaternion => posed(swivel).upper,
      });
    }

    // A continued seed kept inside the root's limits (Tolani, Goswami and
    // Badler 2000, section 3.2.3): the seed itself where a feasible interval
    // holds it, else the nearer end of the feasible interval overlapping the
    // seed's own (`IAutoMovieSwivelSeed.feasible`), the same connected
    // interval moved by the target. Where none overlaps it, the interval
    // vanished: null, reported (`IAutoMovieSwivelSeed.vanished`). A seed with
    // no interval of its own stays where it is.
    function feasibleStart(
      posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
      swivel: number,
    ): number | null {
      const held: IAutoMovieSwivelArcs.IArc | undefined = props.near?.feasible;
      if (held === undefined) return swivel;
      const arcs: IAutoMovieSwivelArcs.IArc[] | "all" = feasibleOf(posed);
      if (
        arcs === "all" ||
        AutoMovieEngineSwivelArcs.holding(arcs, swivel) !== null
      )
        return swivel;
      const next: IAutoMovieSwivelArcs.IArc | undefined = arcs.find(
        (arc: IAutoMovieSwivelArcs.IArc): boolean => overlappingArcs(arc, held),
      );
      if (next === undefined) {
        vanished = true;
        return null;
      }
      const shift: number =
        360 * Math.round(((next.from + next.to) / 2 - swivel) / 360);
      const from: number = next.from - shift;
      const to: number = next.to - shift;
      return Math.abs(from - swivel) <= Math.abs(to - swivel) ? from : to;
    }

    // A requested rotation on a limb whose mid segment twists distally is
    // continued in the arc of swivels its seed was admitted in, where the end
    // joint's box and the mid segment's twist range both admit the rotation
    // (Tolani, Goswami and Badler 2000, section 3.2.4): the start itself while
    // the arc still holds it, else the admitted swivel nearest it
    // (`distalEndSwivelNearest`) only where that swivel's arc overlaps the
    // seed's. Where none does, the arc vanished: null, reported, and
    // unreached as well where the nearest swivel is the box's alone, which
    // `distalEndSwivelNearest` returns only when no swivel admits the
    // rotation. A seed admitted in no arc follows an admitted swivel only
    // within the refinement's own bracket (`AutoMovieEngineHingedArmSwivel.reach`).
    function admittedStart(
      posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
      swivel: number,
    ): number | null {
      const arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null = arcsOf(posed);
      if (arcs === null) return swivel;
      const range: AutoMovieEngineDistalTwistSwivelRange.IRange | null =
        twisting(posed);
      const start: number | null =
        AutoMovieEngineKinematics.distalEndSwivelNearest(arcs, range, swivel);
      if (start === null || start === swivel) return swivel;
      const held: IAutoMovieSwivelArcs.IArc | undefined = props.near?.admitted;
      if (held === undefined) {
        const turn: number = start - swivel;
        return Math.abs(turn - 360 * Math.round(turn / 360)) <=
          AutoMovieEngineHingedArmSwivel.reach(props.near ?? {})
          ? start
          : swivel;
      }
      const around: IAutoMovieSwivelArcs.IArc | null = distalEndSwivelAdmitted(
        arcs,
        range,
        start,
      );
      if (around !== null && overlappingArcs(around, held)) return start;
      vanished = true;
      // The interval around an admitted swivel always exists (resolution 0),
      // so none here means the start is not admitted: no swivel is.
      if (around === null) unreached = true;
      return null;
    }

    // On a limb whose mid segment takes no distal twist and whose end joint
    // has an immobile axis (an ankle), the requested rotation holds only at
    // that axis's roots, at most two swivels a branch in closed form
    // (`immobileAxisSwivels`, Tolani, Goswami and Badler 2000, section
    // 3.2.3: an end-joint limit is a sinusoid of the swivel): the root nearest
    // the start, so a knee keeps the side the seed chose.
    function rootStart(
      posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
      swivel: number,
    ): number {
      const roots: number[] | null = immobileRoots(posed);
      if (roots === null || roots.length === 0) return swivel;
      let best: number = swivel;
      let apart: number = Infinity;
      for (const root of roots) {
        const turn: number = root - swivel;
        const distance: number = Math.abs(turn - 360 * Math.round(turn / 360));
        if (distance < apart) {
          apart = distance;
          best = root;
        }
      }
      return best;
    }

    // A continued fit's start: the seed kept inside the root's feasible
    // interval, then inside the arc its requested rotation is admitted in or
    // at the immobile axis's root nearest it; a start the rotation moves out of
    // the feasible interval keeps the feasible one, which the ranking puts
    // first. Null where an interval vanished, the seed then refined alone.
    function continuedStart(
      posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
      swivel: number,
    ): number | null {
      const feasible: number | null = feasibleStart(posed, swivel);
      if (feasible === null) return null;
      const turned: number | null =
        rotation === undefined
          ? feasible
          : lowerBasis.twistPlacement === "distal"
            ? admittedStart(posed, feasible)
            : strain === undefined
              ? rootStart(posed, feasible)
              : feasible;
      if (turned === null) return null;
      if (turned === feasible || props.near?.feasible === undefined)
        return turned;
      const arcs: IAutoMovieSwivelArcs.IArc[] | "all" = feasibleOf(posed);
      return arcs === "all" ||
        AutoMovieEngineSwivelArcs.holding(arcs, turned) !== null
        ? turned
        : feasible;
    }

    function search(trusting: boolean): IAutoMovieHingedArticulation | null {
      return AutoMovieEngineKinematics.hingedArmArticulation({
        upper: prepared.upper,
        midOffset: prepared.lowerOffset,
        midRest: prepared.lowerRotation,
        endOffset: prepared.effectorOffset,
        hinge: axes.flexion,
        target: props.target,
        ...(range === null ? {} : { range }),
        prepared: rig
          .hingedGeometry()
          ?.target(props.target, range ?? undefined),
        // A fit of a nearby target continued from its seed refines that seed
        // alone (`IAutoMovieSwivelNear`).
        ...(props.near === undefined ? {} : { near: props.near }),
        // A swept fit's seed only starts the bounded sweep's stop
        // (`IAutoMovieFitChainToTargetProps.incumbent`).
        ...(props.near !== undefined || props.incumbent === undefined
          ? {}
          : { incumbent: props.incumbent }),
        // A continued fit starts from its seed continued along time
        // (`continuedStart`): kept inside the root's feasible interval and the
        // arc the requested rotation is admitted in, never jumping to another.
        ...(props.near === undefined ? {} : { nearest: continuedStart }),
        ...(strain === undefined ? {} : { tie: AutoMovieEngineRomTolerance }),
        // With no hint side, reference or obstruction, every actual term is
        // non-negative in the original arithmetic: ROM excess, rotation angle
        // and squared clinical effort. An exact-zero original first candidate
        // cannot be improved, including by the later local refinements.
        ...(strain === undefined &&
        props.obstruction === undefined &&
        props.referencePose === undefined &&
        side === null
          ? { minimum: { overshoot: 0, deviation: 0 } }
          : {}),
        // The root's box, or its swing-twist range, refuses swivels its
        // overshoot can only score above zero, so the sweep spares them
        // (`boxExcludedSwivels`). The range is read in the frame
        // `jointRomOvershoot` reads it in without a rig.
        // Under the continuous cost every term of the deviation is
        // non-negative, so twice the hint-side term is a lower bound of it; the
        // mid joint circles the root-to-target axis as the swivel turns, so
        // that term is a sinusoid of the swivel, bounded over an interval in
        // closed form (`hingedChainSide.bound`), and the sweep scores only the swivels the
        // bound leaves open (`hingedSwivelBounded`). A requested rotation on a
        // limb whose mid segment twists distally adds the least the end joint
        // must miss it by (`distalEndSwivelMiss`): where no swivel lets the
        // wrist take the rotation, the fit is a minimisation of that miss, and
        // the bound leaves only the swivels near its minimum to score. Under
        // task priority (a strain) the first key is that rotation error alone,
        // so the miss alone bounds it and the hint's side plays no part: the
        // swivels whose miss lies in a later bucket of the tie than a legal
        // candidate's error are never scored, and the strain is read only
        // among the rest.
        ...((strain === undefined && side !== null) || missed || anchored
          ? {
              bound: (
                upper: (swivel: number) => IAutoMovieQuaternion,
                posed: (
                  swivel: number,
                ) => AutoMovieEngineHingedArmSwivel.IPoseResult,
              ): ((low: number, high: number) => number) => {
                const sided: ((low: number, high: number) => number) | null =
                  side === null || strain !== undefined
                    ? null
                    : hingedChainSide.bound(offsetOf(upper), side);
                const miss: ((low: number, high: number) => number) | null =
                  missed ? missOf(posed) : null;
                const geometric: (low: number, high: number) => number =
                  sided === null
                    ? (miss ?? ((): number => 0))
                    : miss === null
                      ? sided
                      : (low: number, high: number): number =>
                          sided(low, high) + miss(low, high);
                if (!anchored) return geometric;
                const lower: number =
                  before[1] === null ? 0 : apart(posed(0).lower, before[1]);
                return hingedReferenceInterval(
                  geometric,
                  upper,
                  before[0],
                  lower,
                  anchor,
                );
              },
            }
          : {}),
        // The closed-form start of the local search (`hingedSwivelPole`):
        // without a requested rotation, the side sinusoid's peak, the pole of
        // two-bone IK, which is the whole score's minimiser when no reference
        // or obstruction is asked (`direct`, the clinical effort's 1e-9
        // tie-break aside); with one on a limb whose mid joint takes no distal
        // twist, the swivel that needs the least end-joint articulation
        // (`hingedRotationStart`), accepted only when the rotation is then met.
        // Either way the sweep decides what the local result leaves unmet.
        // A bend that is the place a completed elbow search chose
        // (`IAutoMovieFitChainToTargetProps.placed`) starts the local search at
        // its pole and is answered there when legal, whether or not the
        // rotation is met: the place was searched once, by that search. Where
        // it is not legal, the legal swivel nearest it answers, and a continued
        // fit follows it from its seed (`AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationProps.placed`).
        ...(strain !== undefined
          ? {}
          : props.placed === true && side !== null
            ? {
                pole: (
                  posed: (
                    swivel: number,
                  ) => AutoMovieEngineHingedArmSwivel.IPoseResult,
                ): number | null =>
                  hingedChainSide.peak(
                    offsetOf(
                      (swivel: number): IAutoMovieQuaternion =>
                        posed(swivel).upper,
                    ),
                    side,
                  ),
                placed: true,
              }
            : turn === null
              ? side === null
                ? {}
                : {
                    pole: (
                      posed: (
                        swivel: number,
                      ) => AutoMovieEngineHingedArmSwivel.IPoseResult,
                    ): number | null =>
                      hingedChainSide.peak(
                        offsetOf(
                          (swivel: number): IAutoMovieQuaternion =>
                            posed(swivel).upper,
                        ),
                        side,
                      ),
                    ...(props.referencePose === undefined &&
                    props.obstruction === undefined
                      ? { direct: true }
                      : {}),
                  }
              : rotation === undefined
                ? {}
                : {
                    // A mid segment that twists distally (a forearm) turns about
                    // its own axis for free, so its start leaves the end joint
                    // the least swing (`hingedTwistStart`).
                    pole: (
                      posed: (
                        swivel: number,
                      ) => AutoMovieEngineHingedArmSwivel.IPoseResult,
                    ): number | null =>
                      lowerBasis.twistPlacement === "distal"
                        ? hingedTwistStart(prepared, posed, rotation!)
                        : hingedRotationStart(prepared, posed, rotation!),
                    met: (
                      upper: IAutoMovieQuaternion,
                      lower: IAutoMovieQuaternion,
                    ): boolean =>
                      measure(upper, lower) <= AutoMovieEngineRomTolerance,
                    // Where the rotation's certified miss exceeds the joints'
                    // tolerance over every step of a branch's turn, no swivel of
                    // the branch is met: the measured error is never below that
                    // miss, so the pole start, accepted only when met, is not run.
                    ...(missed
                      ? {
                          unmet: (
                            posed: (
                              swivel: number,
                            ) => AutoMovieEngineHingedArmSwivel.IPoseResult,
                          ): boolean => {
                            const miss:
                              | ((low: number, high: number) => number)
                              | null = missOf(posed);
                            if (miss === null) return false;
                            for (
                              let low: number = 0;
                              low < 360;
                              low += AutoMovieEngineHingedArmSwivel.STEP
                            )
                              if (
                                miss(
                                  low,
                                  low + AutoMovieEngineHingedArmSwivel.STEP,
                                ) <= AutoMovieEngineRomTolerance
                              )
                                return false;
                            return true;
                          },
                        }
                      : {}),
                    // An end joint with one immobile axis (an ankle) takes the
                    // rotation only where the rotation demanded of it reads that
                    // axis neutral: at most two swivels a branch, in closed form
                    // (`immobileAxisSwivels`). A distal twist carries part of
                    // the demand in the mid segment instead, so it keeps the
                    // search.
                    ...(lowerBasis.twistPlacement === "distal"
                      ? {
                          // A distal twist carries the hand's turn about the
                          // forearm, so the wrist's two angles are read off
                          // where the forearm points and each bound of its box
                          // is an arc of swivels (`distalEndSwivelArcs`): the
                          // candidate is the swivel inside the box nearest the
                          // hint's pole, or the least-swing start without a hint.
                          closed: (
                            posed: (
                              swivel: number,
                            ) => AutoMovieEngineHingedArmSwivel.IPoseResult,
                          ): number[] | null => {
                            const arcs:
                              | IAutoMovieSwivelArcs.IArc[]
                              | "all"
                              | null = arcsOf(posed);
                            if (arcs === null) return null;
                            const desired: number | null =
                              (side === null
                                ? null
                                : hingedChainSide.peak(
                                    offsetOf(
                                      (swivel: number): IAutoMovieQuaternion =>
                                        posed(swivel).upper,
                                    ),
                                    side,
                                  )) ??
                              hingedTwistStart(prepared, posed, rotation!);
                            if (desired === null) return null;

                            // The forearm's own twist range admits an interval
                            // of swivels too (`AutoMovieEngineDistalTwistSwivelRange`): the
                            // candidate is the swivel nearest the desired one
                            // that both the box and that range admit. A reference
                            // pose weighs a degree of turn from it like a degree
                            // of error, so the admissible swivel nearest the pole
                            // is not its ranking's choice: such a fit keeps the
                            // box's own candidate and the search behind it.
                            const nearest: number | null =
                              AutoMovieEngineKinematics.distalEndSwivelNearest(
                                arcs,
                                props.referencePose !== undefined
                                  ? null
                                  : twisting(posed),
                                desired,
                              );
                            return nearest === null ? null : [nearest];
                          },
                        }
                      : {
                          closed: immobileRoots,
                        }),
                  }),
        // The arc the chosen swivel's requested rotation is admitted in, which
        // the seed carries for the fit continuing it.
        chosen: (
          posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
          swivel: number,
        ): void => {
          const feasible: IAutoMovieSwivelArcs.IArc[] | "all" =
            feasibleOf(posed);
          feasibleArc =
            feasible === "all"
              ? null
              : AutoMovieEngineSwivelArcs.holding(feasible, swivel);
          if (rotation === undefined || lowerBasis.twistPlacement !== "distal")
            return;
          // The answer is refined to the swivel's resolution, so it keeps the
          // admitted arc it lies within that of (`distalEndSwivelAdmitted`).
          const arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null =
            arcsOf(posed);
          admittedArc =
            arcs === null
              ? null
              : distalEndSwivelAdmitted(
                  arcs,
                  twisting(posed),
                  swivel,
                  AutoMovieEngineHingedArmSwivel.RESOLUTION,
                );
        },
        excluded: (
          upper: (swivel: number) => IAutoMovieQuaternion,
        ): ((low: number, high: number) => boolean) =>
          AutoMovieEngineKinematics.boxExcludedSwivels({
            basis: upperBasis,
            frame: props.restFrames?.[props.chain.upper],
            constraint: prepared.upperDomain.constraint,
            joint:
              upperPrepared ??
              AutoMovieEngineSwingTwistRange.of(props.chain.upper),
            rotation: upper,
          }),
        // Where that refusal covers every swivel no candidate is legal, and the
        // least overshoot starts from the swivels at which each limit of the
        // root's box is least violated (`boxLeastSwivels`). An obstruction adds
        // a term those limits do not bound, so such a fit keeps the sweep.
        ...(props.obstruction === undefined
          ? {
              least: (
                upper: (swivel: number) => IAutoMovieQuaternion,
              ): number[] | null =>
                AutoMovieEngineKinematics.boxLeastSwivels({
                  basis: upperBasis,
                  frame: props.restFrames?.[props.chain.upper],
                  constraint: prepared.upperDomain.constraint,
                  rotation: upper,
                }),
            }
          : {}),
        score: (
          upper: IAutoMovieQuaternion,
          lower: IAutoMovieQuaternion,
          swivel: number,
          posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
        ): IFitHingedChainCandidateScoreResult => {
          const {
            mid,
            above,
            lowerWorld,
            effort,
            overshoot,
            turned,
            midTurn,
          }: IHingedReading = reading(upper, lower, false);
          if (strain !== undefined)
            return {
              overshoot,
              deviation: 0,
              ...(turn === null
                ? {}
                : {
                    exact: (): number =>
                      trusting && shown(posed, swivel)
                        ? 0
                        : measure(upper, lower, above),
                  }),
              // A reference pose keeps its side through a stroke, so its turn
              // decides before the strain; without one the strain decides.
              tiebreak: (): number =>
                props.referencePose === undefined
                  ? strain(
                      upper,
                      lower,
                      lowerWorld ??
                        AutoMovieEngineQuaternion.multiply(above!, lower),
                    )
                  : anchor * (apart(upper, before[0]) + midTurn),
            };
          // The hint's side weighs as the mid joint leaves the line to the
          // target: a straight limb has no side, and a rounding-sized offset's
          // direction must not rank swivels.
          let away: number = 0;
          if (side !== null) {
            const offset: IAutoMovieVector3 = across(mid!);
            const off: number = AutoMovieEngineVector3.length(offset);
            if (off >= 1e-12)
              away =
                (1 -
                  AutoMovieEngineVector3.dot(
                    AutoMovieEngineVector3.scale(offset, 1 / off),
                    side,
                  )) *
                Math.min(1, off / hingedChainSide.SIDED);
          }
          // The effector's error is the costly term and is never negative, so
          // the sum without it, added in the same order, is a lower bound of
          // the tie-break (rounding is monotone), and the error is computed
          // only for a comparison the bound cannot decide.
          if (turn === null)
            return {
              overshoot,
              deviation: 0 + 2 * away + turned + 1e-9 * effort,
            };
          return {
            overshoot,
            deviation: 0 + 2 * away + turned + 1e-9 * effort,
            exact: (): number =>
              measure(upper, lower, above) + 2 * away + turned + 1e-9 * effort,
          };
        },
      });
    }

    // A requested rotation on a limb without distal twist, with a hint side:
    // the closed roots of its end joint answer in one pass wherever their order
    // is certain (`fitHingedClosedRoots`); the search below answers the rest.
    if (
      rotation !== undefined &&
      strain === undefined &&
      side !== null &&
      lowerBasis.twistPlacement !== "distal"
    ) {
      const geometry: IAutoMovieHingedArmSwivel.IPreparedTarget | undefined =
        rig.hingedGeometry()?.target(props.target, range ?? undefined);
      const rooted: fitHingedClosedRoots.ISolved | null =
        geometry === undefined
          ? null
          : fitHingedClosedRoots({
              prepared,
              geometry,
              near: props.near,
              rotation,
              end: (ended ??= hingedEnd(props, rig)),
              score: (
                upper: IAutoMovieQuaternion,
                lower: IAutoMovieQuaternion,
              ): fitHingedClosedRoots.IScore | null => {
                const read: IHingedReading | null = reading(
                  upper,
                  lower,
                  true,
                  true,
                );
                if (read === null) return null;
                const offset: IAutoMovieVector3 = across(read.mid!);
                const off: number = AutoMovieEngineVector3.length(offset);
                const away: number =
                  off < 1e-12
                    ? 0
                    : (1 -
                        AutoMovieEngineVector3.dot(
                          AutoMovieEngineVector3.scale(offset, 1 / off),
                          side,
                        )) *
                      Math.min(1, off / hingedChainSide.SIDED);
                return {
                  joint: read.joint!,
                  above: read.above!,
                  overshoot: read.overshoot,
                  deviation: 0 + 2 * away + read.turned + 1e-9 * read.effort,
                };
              },
              error: measure,
            });
      if (rooted !== null)
        return {
          hinge: prepared.hinge,
          upper: rooted.joint,
          lower: midOf(rooted.lower).joint,
          shortfall: rooted.shortfall,
          seed: { swivel: rooted.swivel, branch: rooted.branch },
        };
    }
    let solved: IAutoMovieHingedArticulation | null = search(certifying);
    if (
      solved !== null &&
      certifying &&
      hingedSwivelAhead.rank(
        measure(solved.upper, solved.lower),
        AutoMovieEngineRomTolerance,
      ) !==
        hingedSwivelAhead.rank(solved.deviation, AutoMovieEngineRomTolerance)
    )
      solved = search(false);
    if (solved === null) return null;

    // The chosen candidate's root angles: one of the last two decomposed when
    // its score read them, else decomposed now, the same pure reading of the
    // same record.
    const upper: IAutoMovieJointPose = anglesOf(solved.upper);
    const lower: IAutoMovieJointPose = midOf(solved.lower).joint;
    return {
      hinge: prepared.hinge,
      upper,
      lower,
      shortfall: solved.shortfall,
      seed: {
        swivel: solved.swivel,
        branch: solved.branch,
        ...(admittedArc === null ? {} : { admitted: admittedArc }),
        ...(feasibleArc === null ? {} : { feasible: feasibleArc }),
        ...(vanished ? { vanished: true } : {}),
        ...(unreached ? { unreached: true } : {}),
      },
      ...(strain === undefined
        ? {}
        : {
            value: {
              overshoot: solved.overshoot,
              error: certifying
                ? measure(solved.upper, solved.lower)
                : solved.deviation,
              strain: solved.second ?? 0,
            },
          }),
    };
  }
}

/*
 * A hinged two-bone chain posed at a prescribed swivel and bend branch, with no
 * search, score or continuation: the closed-form articulation a caller that
 * chooses its own swivel (an arm trajectory) evaluates.
 *
 * The request is the fit's own (`IFitChainToTargetProps`); its `near`'s swivel
 * and branch, `strain`, reference and bend hint are not read, since the swivel
 * is given, while the `near`'s twist, read from the caller's twist curve, is
 * placed by the final orientation (`IAutoMovieSwivelSeed.twist`) and never
 * solved. Its `obstruction` is read once, at the placed
 * mid and end joints, exactly as the hinged fit reads a candidate
 * (`fitHingedChainCandidate`), so a caller can tell a placement that passes
 * through what the fit keeps clear of. The hinge angle of the chosen branch
 * comes from the span (`AutoMovieEngineHingedArmSwivel.branches`, each branch stopped on the
 * legal shell when the target lies outside the hinge's range), the root is
 * aimed and turned by the swivel (`AutoMovieEngineHingedArmSwivel.pose`), both joints are
 * decomposed through the fit's own clinical domains and clamped by its ROM
 * clamp, and a requested effector rotation is laid by the fit's own final
 * orientation (`orientChainEffector`: the distal twist split and the end
 * joint's range projection), the tail of the hinged fit for one candidate.
 *
 * The same swivel's joint angles before the range of motion applies are
 * `fitHingedChainAt.free`'s, read without placing the chain.
 * Parameter props: The fit request: source pose, chain, rig tables and target; an
 * optional effector rotation.
 * Parameter swivel: The swivel, degrees, in the frame `IAutoMovieSwivelNear` and
 * the fit's seeds use.
 * Parameter branch: The bend branch, 0 or 1; clamped to the branches the target
 * has.
 * Returns: The posed chain, its seed, the shortfall from the target on the
 * legal shell, metres, whether the range of motion moved a joint off the
 * swivel's pose, and the obstruction's reading there; null when the chain is
 * not a hinged two-bone chain or is degenerate.
 */
function placeHingedChain(
  props: IAutoMovieFitChainToTargetProps,
  at: prepareHingedChainSource.IPrepared | null,
  swivel: number,
  branch: number,
): AutoMovieEngineMotionKinematics.IHingedChainPlacement | null {
  if (at === null) return null;
  const index: number = Math.min(
    Math.max(0, Math.round(branch)),
    at.branches.length - 1,
  );
  const stop: IAutoMovieHingedArmSwivel.IStop = at.branches[index]!;
  const posed: ReturnType<
    (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult
  > = AutoMovieEngineHingedArmSwivel.pose(at.chain, stop.theta)(swivel);
  const unclamped: readonly [IAutoMovieJointPose, IAutoMovieJointPose] =
    decomposedLower(props, at, posed);
  const upper: IAutoMovieJointPose = at.workspace.clamp(unclamped[0]);
  const lower: IAutoMovieJointPose = at.workspace.clamp(unclamped[1]);
  // Whether the range of motion moved either joint off the swivel's own
  // pose, which moves the end joint off the target.
  function moved(a: IAutoMovieJointPose, b: IAutoMovieJointPose): boolean {
    return (
      Math.abs((a.flexion ?? 0) - (b.flexion ?? 0)) > 1e-9 ||
      Math.abs((a.abduction ?? 0) - (b.abduction ?? 0)) > 1e-9 ||
      Math.abs((a.twist ?? 0) - (b.twist ?? 0)) > 1e-9
    );
  }

  // The obstruction at the swivel's own mid and end joints in world space,
  // composed as the hinged fit composes a candidate's.
  let blocked: number = 0;
  if (props.obstruction !== undefined) {
    const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      at.prepared.upper.worldRotation,
      posed.upper,
    );
    const mid: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      at.prepared.upper.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(turned, at.prepared.lowerOffset),
    );
    const end: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      mid,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(turned, at.prepared.lowerRotation),
          posed.lower,
        ),
        at.prepared.effectorOffset,
      ),
    );
    blocked = props.obstruction(mid, end);
  }
  return {
    pose: orientChainEffector(
      props,
      at.workspace.pose(upper, lower),
      at.prepared,
      at.workspace.rig,
    ),
    seed: { swivel, branch: index },
    shortfall: stop.shortfall,
    clamped: moved(unclamped[0], upper) || moved(unclamped[1], lower),
    blocked,
  };
}

/*
 * `fitHingedChainAt.free` on a prepared request (`prepareHingedChainSource`).
 */
function freeHingedChain(
  props: IAutoMovieFitChainToTargetProps,
  at: prepareHingedChainSource.IPrepared | null,
  swivel: number,
  branch: number,
): AutoMovieEngineMotionKinematics.IHingedChainFreeFit | null {
  if (at === null) return null;
  const index: number = Math.min(
    Math.max(0, Math.round(branch)),
    at.branches.length - 1,
  );
  const posed: ReturnType<
    (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult
  > = AutoMovieEngineHingedArmSwivel.pose(
    at.chain,
    at.branches[index]!.theta,
  )(swivel);
  const [upper, lower]: readonly [IAutoMovieJointPose, IAutoMovieJointPose] =
    decomposedLower(props, at, posed);
  const effector: IFreeEffector | null = freeEffector(props, at, posed);
  return {
    upper,
    lower,
    effector: effector?.pose ?? null,
    charts: {
      upper: hingeCharts(
        props.chain.upper,
        posed.upper,
        at.upperBasis,
        props.restFrames?.[props.chain.upper],
      ),
      effector: effector?.charts ?? null,
    },
  };
}

/*
 * The root's and the mid joint's clinical angles of a swivel's pose before the
 * range of motion applies, each decomposed on its prepared basis in its own
 * domain.
 */
function decomposedLower(
  props: IAutoMovieFitChainToTargetProps,
  at: prepareHingedChainSource.IPrepared,
  posed: AutoMovieEngineHingedArmSwivel.IPoseResult,
): readonly [IAutoMovieJointPose, IAutoMovieJointPose] {
  return [
    {
      bone: props.chain.upper,
      ...AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
        posed.upper,
        at.upperBasis,
        props.restFrames?.[props.chain.upper],
        at.prepared.upperDomain,
      ),
    },
    {
      bone: props.chain.lower,
      ...AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
        posed.lower,
        at.lowerBasis,
        props.restFrames?.[props.chain.lower],
        at.prepared.lowerDomain,
      ),
    },
  ];
}

/*
 * The end joint's angles at the swivel before its range applies: the requested
 * effector rotation relative to the mid bone posed by the hinge alone (no
 * distal twist), decomposed on the end joint's clinical basis in its own
 * domain, as `orientChainEffector` reads the same rotation before it splits the
 * twist and projects; null without a requested rotation.
 */
function freeEffector(
  props: IAutoMovieFitChainToTargetProps,
  at: prepareHingedChainSource.IPrepared,
  posed: AutoMovieEngineHingedArmSwivel.IPoseResult,
): IFreeEffector | null {
  if (props.effectorRotation === undefined) return null;
  const effector: IAutoMovieFitChainToTargetProps["chain"]["effector"] =
    props.chain.effector;
  const lower: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        at.prepared.upper.worldRotation,
        posed.upper,
      ),
      at.prepared.lowerRotation,
    ),
    posed.lower,
  );
  const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(at.prepared.effectorBaseRotation),
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(lower),
        props.effectorRotation,
      ),
    ),
  );
  const basis: IAutoMovieJointAxes =
    at.workspace.rig?.basis(effector, "decomposeJointRotation axes") ??
    basisOf(props.jointAxes?.[effector]);
  const bone: IAutoMovieBone | undefined = props.skeleton.bones.find(
    (b: IAutoMovieBone): boolean => b.bone === effector,
  );
  return {
    pose: {
      bone: effector,
      ...AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
        local,
        basis,
        props.restFrames?.[effector],
        {
          bone: effector,
          constraint: AutoMovieEngineKinematics.getConstraint(
            effector,
            bone?.constraint ?? null,
          ),
        },
      ),
    },
    charts: hingeCharts(effector, local, basis, props.restFrames?.[effector]),
  };
}

/*
 * The end joint's angles and both their Euler charts.
 */
interface IFreeEffector {
  /*
   * The reading the end joint's domain chooses.
   */
  pose: IAutoMovieJointPose;

  /*
   * The principal and the alternate chart.
   */
  charts: AutoMovieEngineMotionKinematics.IHingedChainJointCharts;
}

/*
 * A joint rotation's two Euler readings, clinical degrees: the principal chart
 * and the other triple that composes to the same rotation
 * (`alternateRigJointAngles`), each lifted through the joint's rest frame as
 * the decomposition lifts its own (`toClinicalAngle`). These are the two
 * families of solutions Tolani, Goswami and Badler 2000 (section 3.3) find for
 * the root's and the end joint's angles.
 */
function hingeCharts(
  bone: IAutoMovieJointPose["bone"],
  q: IAutoMovieQuaternion,
  basis: IAutoMovieJointAxes,
  frame: IAutoMovieRestFrame | undefined,
): AutoMovieEngineMotionKinematics.IHingedChainJointCharts {
  const rig: IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
      q,
      basis,
    );
  // Right-handedness of the basis, as the decomposition reads it.
  const handed: 1 | -1 =
    AutoMovieEngineVector3.dot(
      basis.twist,
      AutoMovieEngineVector3.cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const other: IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematics.alternateRigJointAngles(
      rig,
      basis.rotationOrder === "flexion-abduction-twist"
        ? undefined
        : basis.twistPlacement,
      handed,
    );
  function lifted(angles: IAutoMovieResolvedJointAngles): IAutoMovieJointPose {
    return {
      bone,
      flexion: AutoMovieEngineClinicalAngle.toClinicalAngle(
        angles.flexion,
        frame?.flexion,
      ),
      abduction: AutoMovieEngineClinicalAngle.toClinicalAngle(
        angles.abduction,
        frame?.abduction,
      ),
      twist: AutoMovieEngineClinicalAngle.toClinicalAngle(
        angles.twist,
        frame?.twist,
      ),
    };
  }
  return [lifted(rig), lifted(other)];
}

/*
 * The end joint as its rotation error reads it (`fitHingedRotationError`): its
 * clinical basis, rest frame, range and the inverse of its fixed rest
 * rotation.
 */
interface IHingedEnd {
  /*
   * The end joint's clinical basis, admitted and normalized.
   */
  basis: IAutoMovieJointAxes;

  /*
   * Its rest frame, when the rig gives one.
   */
  frame: IAutoMovieRestFrame | undefined;

  /*
   * Its resolved range of motion.
   */
  constraint: IAutoMovieJointConstraint | null;

  /*
   * The inverse of the fixed rotation from the mid bone to the end joint's
   * rest.
   */
  restInverse: IAutoMovieQuaternion;
}

/*
 * Read the end joint as `fitHingedRotationError` reads it, from the rig when
 * one is lent.
 */
function hingedEnd(
  props: IAutoMovieFitChainToTargetProps,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
): IHingedEnd {
  const effector: AutoMovieHumanoidBone = props.chain.effector;
  const bone: IAutoMovieBone | undefined = rig.bone(effector);
  return {
    basis: rig.basis(effector, "decomposeJointRotation axes"),
    frame: props.restFrames?.[effector],
    constraint: AutoMovieEngineKinematics.getConstraint(
      effector,
      bone?.constraint ?? null,
    ),
    restInverse: rig.effectorRestInverse(),
  };
}

/*
 * How far inside a bound, in sine or projected units, a closed-form candidate
 * stands: past the rounding of the fit and of the decomposition, far under the
 * joints' tolerance.
 */
const INSIDE_SWIVEL: number = 1e-7;

/*
 * Whether two arcs of swivels, degrees, share a swivel: the second taken in the
 * full turn that brings its centre nearest the first's.
 */
function overlappingArcs(
  a: IAutoMovieSwivelArcs.IArc,
  b: IAutoMovieSwivelArcs.IArc,
): boolean {
  const shift: number =
    360 * Math.round((a.from + a.to - b.from - b.to) / 2 / 360);
  return b.from + shift <= a.to && a.from <= b.to + shift;
}

/*
 * The hint side's full-weight distance (`hingedChainSide.SIDED`), metres.
 */
/*
 * What a candidate reads of its mid rotation alone, read once per rotation
 * record.
 */
interface IHingedMid {
  /*
   * The mid rotation the values were read from.
   */
  rotation: IAutoMovieQuaternion;

  /*
   * Its clinical angles.
   */
  joint: IAutoMovieJointPose;

  /*
   * Their ROM overshoot, degrees.
   */
  overshoot: number;

  /*
   * Their clinical effort.
   */
  effort: number;

  /*
   * Degrees the mid joint turns from the reference pose's; 0 without one.
   */
  turned: number;
}

/*
 * A root rotation's decomposed angles and the overshoot its chart choice scored
 * (NaN where it scored none).
 */
interface IHingedAngles {
  /*
   * The candidate's root rotation.
   */
  rotation: IAutoMovieQuaternion;

  /*
   * Its clinical angles.
   */
  joint: IAutoMovieJointPose;

  /*
   * The gate's sum of those angles under the root's ungated constraint,
   * degrees; undefined where the chart choice scored none.
   */
  overshoot: number | undefined;
}

/*
 * What each candidate reads besides the hint's side, shared with its lazy exact
 * score.
 */
interface IHingedReading {
  /*
   * The root's clinical angles; absent where its range read its rotation alone
   * and nothing needed them yet.
   */
  joint: IAutoMovieJointPose | undefined;

  /*
   * Completed world frame preceding the lower articulation, for this exact
   * upper candidate.
   */
  above: IAutoMovieQuaternion | undefined;

  /*
   * The mid joint's place, world metres; absent when task priority never reads
   * it.
   */
  mid: IAutoMovieVector3 | undefined;

  /*
   * The mid bone's world rotation.
   */
  lowerWorld: IAutoMovieQuaternion | undefined;

  /*
   * Actual clinical effort for continuous-cost policy; unused zero in
   * task-priority mode.
   */
  effort: number;

  /*
   * The ROM overshoot of both joints plus the obstruction, degrees.
   */
  overshoot: number;

  /*
   * Actual weighted reference turn for continuous-cost policy; task-priority
   * reads it lazily.
   */
  turned: number;

  /*
   * Fixed branch's lower-reference turn, for lazy task-priority comparison.
   */
  midTurn: number;
}

interface IFitHingedChainCandidateRange {
  min: number;
  max: number;
}

interface IFitHingedChainCandidateArcedEntry {
  arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null;
}

interface IFitHingedChainCandidateKnown {
  arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null;
}

interface IFitHingedChainCandidateTwistsEntry {
  range: AutoMovieEngineDistalTwistSwivelRange.IRange | null;
}

interface IFitHingedChainCandidateMissesEntry {
  miss: ((low: number, high: number) => number) | null;
}

interface IFitHingedChainCandidateShowsEntry {
  test: ((swivel: number) => boolean) | null;
}

interface IFitHingedChainCandidateScoreResult {
  overshoot: number;
  deviation: number;
  exact?: () => number;
  tiebreak?: () => number;
}

interface IFitHingedChainCandidateKnownShape {
  range: AutoMovieEngineDistalTwistSwivelRange.IRange | null;
}

interface IFitHingedChainCandidateKnownKnown {
  miss: ((low: number, high: number) => number) | null;
}

interface IFitHingedChainCandidateKnownKnownShape {
  test: ((swivel: number) => boolean) | null;
}
