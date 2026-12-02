import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedArticulation,
  IAutoMovieHingedChainGeometry,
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

import { AutoMovieEngineDefaultJointAxes } from "../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineDistalEndSwivelReadings } from "../kinematics/AutoMovieEngineDistalEndSwivelReadings";
import type { AutoMovieEngineDistalTwistSwivelRange } from "../kinematics/AutoMovieEngineDistalTwistSwivelRange";
import { AutoMovieEngineHingedArmSwivel } from "../kinematics/AutoMovieEngineHingedArmSwivel";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKinematicsJointRotation } from "../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineSwingTwistRange } from "../kinematics/AutoMovieEngineSwingTwistRange";
import { AutoMovieEngineSwivelArcs } from "../kinematics/AutoMovieEngineSwivelArcs";
import { prepareDistalEndSwivelAdmitted } from "../kinematics/internal/distalEndSwivelAdmitted";
import { hingedSwivelAhead } from "../kinematics/internal/hingedSwivelAhead";
import { prepareReadsSwingTwistFrame } from "../kinematics/internal/readsSwingTwistFrame";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineRomTolerance } from "../rom/AutoMovieEngineRomTolerance";
import type { IAutoMovieEngineChainContinuationObserver } from "./IAutoMovieEngineChainContinuationObserver";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineMotionDistalTwist } from "./AutoMovieEngineMotionDistalTwist";
import { AutoMovieEngineMotionJointProjection } from "./AutoMovieEngineMotionJointProjection";
import { basisOf } from "./internal/basisOf";
import { bindChainFitOptions } from "./internal/bindChainFitOptions";
import { continueHingedOrientation } from "./internal/continueHingedOrientation";
import { prepareDistalTwistRange } from "./internal/distalTwistRange";
import {
  type fitHingedClosedRoots,
  prepareFitHingedClosedRoots,
} from "./internal/fitHingedClosedRoots";
import { hingedChainSide } from "./internal/hingedChainSide";
import { prepareHingedReferenceInterval } from "./internal/hingedReferenceInterval";
import { prepareHingedRotationStart } from "./internal/hingedRotationStart";
import { prepareHingedTwistStart } from "./internal/hingedTwistStart";
import { preparePosedHingeSwing } from "./internal/posedHingeSwing";
import { prepareChainFit } from "./internal/prepareChainFit";
import { prepareChainFitSource } from "./internal/prepareChainFitSource";
import { prepareChainFitWorkspace } from "./internal/prepareChainFitWorkspace";
import { prepareHingedChainSource } from "./internal/prepareHingedChainSource";
import { readHingeRange } from "./internal/readHingeRange";
import { prepareSolveChainContinuation } from "./internal/solveChainContinuation";
import { prepareSolveChainFit } from "./internal/solveChainFit";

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
   * earlier one: `prepareSolveSeededChainFit` fits one target
   * and `prepareSolveContinuedChainFit` continues a curve to one.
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

  /**
   * Scorer for the displayed effector rotation of a hinged candidate: its error,
   * degrees, its mid bone's distal twist kept in the basin of the seed being
   * continued (`near`).
   */
  export type IHingedRotationError = (
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
    preparedAbove?: IAutoMovieQuaternion,
    near?: IAutoMovieSwivelNear,
  ) => number;

  /** One target of a hinged fit and the seeds its search may start from. */
  export type IHingedChainGoal = Pick<
    IAutoMovieFitChainToTargetProps,
    "target" | "near" | "incumbent"
  >;

  /** Immutable skeleton-pose reader for the source rig and topology. */
  export type ISeededChainFitSkeletonResolution =
    IAutoMovieSkeletonPoseResolution.IRig;

  /**
   * The interface contract (`IAutoMoviePrepareChainFit.IRig`).
   */
  export type IHingedChainFitRig = IAutoMoviePrepareChainFit.IRig;

  /**
   * Prepare fits of a reachable two-bone chain to model-frame targets under the
   * rig's effective ROM, retaining authored non-chain joints: the pose of
   * prepareSolveChainFit's answer, for a caller that continues no fit from it.
   *
   * @param source The fit request without its target.
   * @returns The reader of a target, model metres: the fitted pose.
   */
  export function prepareFitChainToTarget(
    source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  ): (target: IAutoMovieVector3) => IAutoMoviePose {
    const solve: ISolveSeededChainFit = prepareSolveChainFit(
      prepareChainFitWorkspace(source),
    );
    return (target: IAutoMovieVector3): IAutoMoviePose => solve(target).pose;
  }

  /**
   * Prepare fits of a chain that retain their seed, branch, swivel and planted
   * result.
   *
   * @param source The fit request without its target.
   * @returns The reader of a target, model metres: the fit.
   */
  export function prepareFitSeededChainToTarget(
    source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  ): (target: IAutoMovieVector3) => IAutoMovieSeededChainFit {
    const solve: ISolveSeededChainFit = prepareSolveChainFit(
      prepareChainFitWorkspace(source),
    );
    return (target: IAutoMovieVector3): IAutoMovieSeededChainFit =>
      solve(target);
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
   * The fit of one target of a prepared chain.
   *
   * The target is in model metres and starts from the workspace's own pose,
   * whatever was fitted before. Keep its coordinates unchanged until the fit
   * returns. `near` is a seed to continue for this target only, in place of the
   * source's own: a prescribed seed is placed in closed form where that
   * placement reaches the target within range and clear of the obstruction, and
   * refined from otherwise; it wins over the source's. `incumbent` is a seed
   * that only starts a swept fit's bounded search and never changes its answer;
   * ignored with `near`. `capture` reads the oriented effector while the fit has
   * it.
   */
  export type ISolveSeededChainFit = (
    target: IAutoMovieVector3,
    near?: IAutoMovieSwivelNear,
    incumbent?: IAutoMovieSwivelSeed,
    capture?: IChainEffectorReading,
  ) => IAutoMovieSeededChainFit;

  /**
   * Prepare the fits of a prepared chain's targets.
   *
   * @param workspace The prepared chain.
   * @returns The reader of a target (`ISolveSeededChainFit`).
   */
  export function prepareSolveSeededChainFit(
    workspace: ISeededChainFitWorkspace,
  ): ISolveSeededChainFit {
    return prepareSolveChainFit(workspace);
  }

  /**
   * The continued fit of one target of a prepared chain: where the effector
   * should reach, model metres, the branch and swivel to continue, and an
   * observer that reports which attempts ran and never changes the answer.
   */
  export type ISolveContinuedChainFit = (
    target: IAutoMovieVector3,
    near: IAutoMovieSwivelNear,
    observe?: IAutoMovieEngineChainContinuationObserver,
  ) => IAutoMovieSeededChainFit;

  /**
   * Prepare the continuation of a smooth curve of fits to a prepared chain's
   * targets.
   *
   * The curve's owner supplies the branch and swivel to continue, with a
   * positive tolerance in degrees, and checks the result's effector turn, pole
   * side, range, contacts and branch itself. A two-axis effector first tries
   * its exact orientation roots, then the seed is refined; where neither
   * reaches the target, or the seed is out of range, the whole fit runs cold.
   *
   * @param workspace The prepared chain.
   * @returns The reader of a target (`ISolveContinuedChainFit`).
   */
  export function prepareSolveContinuedChainFit(
    workspace: ISeededChainFitWorkspace,
  ): ISolveContinuedChainFit {
    return prepareSolveChainContinuation(workspace);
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

  /**
   * Prepare one unchanged source for hinged-chain placements and readings at
   * any target, swivel and bend branch, without searching, building the chain's
   * rig setup once.
   *
   * Each `place` or `free` of the result equals the one of a placer prepared
   * from the same request to the bit, for every request that shares the
   * source's rig, pose, chain, topology, clinical tables, reference, bend hint
   * and effector rotation and differs only in its target, `near` or
   * `obstruction`. The setup (the chain's rig constants, clinical domains and
   * articulation-free frames under the source pose) is built here and each call
   * evaluates only its target's swivel chain, as pinocchio builds its model once
   * and writes only its data per query. Keep the source's fields unchanged while
   * the result is in use; it reads no clock and keeps no answer of an earlier
   * call.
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
    if (prepared === null)
      return { place: (): null => null, free: (): null => null };
    const posedAt: IHingedChainPosed = prepareHingedChainPosed(
      source,
      prepared.prepared,
    );
    const proximal: IProximalAngles = prepareProximalAngles(source, prepared);
    const place: IPlaceHingedChain = prepareHingedChainPlace(
      prepared,
      posedAt,
      proximal,
    );
    const free: IFreeHingedChain = prepareHingedChainFree(
      source,
      prepared,
      posedAt,
      proximal,
    );
    return {
      place: (
        props: IAutoMovieFitChainToTargetProps,
        swivel: number,
        branch: number,
      ): IHingedChainPlacement | null => {
        const at: prepareHingedChainSource.IPrepared | null = prepared.at(
          props.target,
        );
        return at === null ? null : place(props, at, swivel, branch);
      },
      free: (
        props: IAutoMovieFitChainToTargetProps,
        swivel: number,
        branch: number,
      ): IHingedChainFreeFit | null => {
        const at: prepareHingedChainSource.IPrepared | null = prepared.at(
          props.target,
        );
        return at === null ? null : free(at, swivel, branch);
      },
    };
  }

  /**
   * A source prepared for placements at any target (`prepareHingedChainAt`).
   */
  export interface IHingedChainPlacer {
    /**
     * The chain placed at a prescribed swivel and branch without searching, by
     * a request sharing the source's fields.
     */
    place(
      props: IAutoMovieFitChainToTargetProps,
      swivel: number,
      branch: number,
    ): IHingedChainPlacement | null;

    /**
     * The chain's joint angles at a swivel and bend branch before the range of
     * motion applies, with no placement, clamp or projection, by a request
     * sharing the source's fields: the root's and the mid joint's decomposition
     * of the swivel's pose, as `place` decomposes them before its clamp, and,
     * for a requested effector rotation, the end joint's rotation relative to
     * the hinge-only mid bone decomposed on the end joint's clinical basis, as
     * the effector's orientation reads that rotation before it splits the twist
     * and projects. These are the angles theta_1 to theta_7 of Tolani, Goswami
     * and Badler 2000 (Graphical Models 62:353, sections 3.2.3 and 3.2.4) at the
     * swivel, the elbow a pure hinge (theta_4) and the wrist's three angles read
     * as one spherical joint, which a caller choosing the swivel and a free turn
     * of the end rotation compares with the joints' ranges (section 3.3, "Joint
     * limits").
     *
     * The swivel is in degrees, in the frame `IAutoMovieSwivelNear` and the
     * fit's seeds use, and the bend branch, 0 or 1, is clamped to the branches
     * the target has. The angles are clinical degrees; null when the chain is
     * not a hinged two-bone chain or is degenerate.
     */
    free(
      props: IAutoMovieFitChainToTargetProps,
      swivel: number,
      branch: number,
    ): IHingedChainFreeFit | null;
  }

  /**
   * Prepare the swivel and bend branch of a posed hinged chain, in the frame the
   * fit's seeds, `IAutoMovieSwivelNear` and the placer use.
   *
   * The branch is the one whose hinge articulation is nearest the given mid
   * joint's; the swivel is the root's turn about the root-to-target line past the
   * aim of that branch (`AutoMovieEngineHingedArmSwivel.prepareRead`); the twist
   * is the mid joint's own, where it has one.
   *
   * @param source The fit request without its target.
   * @returns The reader of the posed effector's place, model metres, and the
   * posed root and mid joints, clinical degrees: the seed; null when the chain is
   * not a hinged two-bone chain or is degenerate.
   */
  export function prepareReadHingedChainSeed(
    source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  ): (
    target: IAutoMovieVector3,
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ) => IAutoMovieSwivelSeed | null {
    const workspace: prepareChainFit.IWorkspace = prepareChainFit(source);
    const prepared: prepareHingedChainSource.ISource | null =
      prepareHingedChainSource(
        { ...source, target: { x: 0, y: 0, z: 0 } },
        workspace,
      );
    if (prepared === null) return (): null => null;
    const composeUpper: AutoMovieEngineKinematicsJointRotation.IComposer =
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        prepared.upperBasis,
        source.restFrames?.[source.chain.upper],
      );
    const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer =
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        prepared.lowerBasis,
        source.restFrames?.[source.chain.lower],
      );
    const posedAt: IHingedChainPosed = prepareHingedChainPosed(
      source,
      prepared.prepared,
    );
    const swivelOf: (
      root: IAutoMovieHingedChainGeometry["upper"],
      target: IAutoMovieVector3,
      upper: IAutoMovieQuaternion,
      theta: number,
    ) => number = AutoMovieEngineHingedArmSwivel.prepareRead(
      hingedGeometryOf(source, prepared.prepared),
    );
    return (
      target: IAutoMovieVector3,
      upper: IAutoMovieJointPose,
      lower: IAutoMovieJointPose,
    ): IAutoMovieSwivelSeed | null => {
      const at: prepareHingedChainSource.IPrepared | null = prepared.at(target);
      if (at === null) return null;
      const root: IAutoMovieQuaternion = composeUpper(upper);
      const mid: IAutoMovieQuaternion = composeLower(lower);
      const posed: IAutoMovieHingedArmSwivel.IPreparedTarget = posedAt(at);
      let branch: number = 0;
      let nearest: number = Infinity;
      at.branches.forEach(
        (stop: IAutoMovieHingedArmSwivel.IStop, index: number): void => {
          const apart: number = AutoMovieEngineQuaternion.angle(
            posed.pose(stop.theta)(0).lower,
            mid,
          );
          if (apart < nearest) {
            nearest = apart;
            branch = index;
          }
        },
      );
      return {
        swivel: swivelOf(
          at.chain.upper,
          at.chain.target,
          root,
          at.branches[branch]!.theta,
        ),
        branch,
        // The mid joint's distal twist, which a prescribed placement from the
        // seed places again and a fit continued from it keeps the basin of
        // (`IAutoMovieSwivelSeed.twist`).
        ...(typeof lower.twist === "number" ? { twist: lower.twist } : {}),
      };
    };
  }

  /**
   * Prepare the scores of the displayed effector-rotation error of one chain's
   * hinged candidates.
   *
   * @param source The fit request without its target.
   * @param prepared The chain's preparation.
   * @param axes The mid bone's axes.
   * @param rotation The requested effector rotation.
   * @param rig The rig of the same unchanged source workspace.
   * @returns The reader of a candidate: its error, degrees.
   */
  export function prepareFitHingedRotationError(
    source: Omit<IAutoMovieFitChainToTargetProps, "target">,
    prepared: IAutoMoviePreparedChainPlant,
    axes: IAutoMovieJointAxes,
    rotation: IAutoMovieQuaternion,
    rig?: IHingedChainFitRig,
  ): IHingedRotationError {
    const { lower: lowerBone, effector } = source.chain;

    // The rig's records of the two bones, read off the skeleton without a rig.
    let lowerRecord: IAutoMovieBone | undefined;
    let effectorRecord: IAutoMovieBone | undefined = rig?.bone(effector);
    if (rig === undefined)
      for (const bone of source.skeleton.bones)
        if (bone.bone === lowerBone && lowerRecord === undefined)
          lowerRecord = bone;
        else if (bone.bone === effector && effectorRecord === undefined)
          effectorRecord = bone;
    const rest: IAutoMovieQuaternion = prepared.effectorBaseRotation;
    const lowerBasis: IAutoMovieJointAxes =
      rig?.basis(lowerBone, "decomposeJointRotation axes") ??
      basisOf(lowerRecord?.axes ?? axes);
    const effectorBasis: IAutoMovieJointAxes =
      rig?.basis(effector, "decomposeJointRotation axes") ??
      basisOf(effectorRecord?.axes ?? source.jointAxes?.[effector]);
    const wanted: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.normalize(rotation);
    const lowerFrame: IAutoMovieRestFrame | undefined =
      source.restFrames?.[lowerBone];
    const effectorFrame: IAutoMovieRestFrame | undefined =
      source.restFrames?.[effector];
    let held: IAutoMovieJointPose = rig?.held() ?? {
      bone: effector,
      flexion: null,
      abduction: null,
      twist: null,
    };
    if (rig === undefined)
      for (const joint of source.pose.joints)
        if (joint.bone === effector) held = joint;
    const effectorHeld: IAutoMovieJointPose = held;
    const clampLower: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
      rig?.clamp(lowerBone) ??
      AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
        lowerBone,
        source.skeleton,
      );
    const clampEffector: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
      rig?.clamp(effector) ??
      AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
        effector,
        source.skeleton,
      );
    const project: IAutoMoviePrepareJointRotationProjection.IProjector =
      rig?.effectorProjection() ??
      AutoMovieEngineMotionJointProjection.prepare({
        domain: {
          bone: effector,
          constraint: AutoMovieEngineKinematics.getConstraint(
            effector,
            effectorRecord?.constraint ?? null,
          ),
        },
        basis: effectorBasis,
        frame: effectorFrame,
        clamp: clampEffector,
      });
    const restInverse: IAutoMovieQuaternion =
      rig?.effectorRestInverse() ?? AutoMovieEngineQuaternion.inverse(rest);
    const decomposeLower: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieResolvedJointAngles =
      AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
        lowerBasis,
        lowerFrame,
        prepared.lowerDomain,
      );
    const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer =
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

    // The held world rotation and its inverse: the rig's own, or composed here.
    const heldRotation: IAutoMovieQuaternion =
      rig?.heldRotation() ??
      AutoMovieEngineQuaternion.multiply(
        rest,
        AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
          effectorBasis,
          effectorFrame,
        )(effectorHeld),
      );
    const heldInverse: IAutoMovieQuaternion =
      rig?.heldRotationInverse() ??
      AutoMovieEngineQuaternion.inverse(heldRotation);
    const untwisted: number | null =
      AutoMovieEngineKinematics.prepareToClinicalAngle(lowerFrame?.twist)(0);

    // A mid bone that twists distally takes its share of the rotation first.
    const twist:
      | ((
          request: AutoMovieEngineMotionDistalTwist.IRequest,
        ) => AutoMovieEngineMotionDistalTwist.IResult)
      | null =
      lowerBasis.twistPlacement === "distal"
        ? AutoMovieEngineMotionDistalTwist.prepareWithProjection({
            lower: lowerBone,
            effector,
            lowerBasis,
            lowerFrame,
            effectorRest: rest,
            effectorRestInverse: restInverse,
            effectorBasis,
            effectorFrame,
            skeleton: source.skeleton,
            clamps: { lower: clampLower, effector: clampEffector },
            projectEffector: project,
            projectEffectorWithQuaternion: project.withQuaternion,
            composeLower,
            preparedEffector,
          })
        : null;
    return (
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      preparedAbove?: IAutoMovieQuaternion,
      near?: IAutoMovieSwivelNear,
    ): number => {
      const above: IAutoMovieQuaternion =
        preparedAbove ??
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            prepared.upper.worldRotation,
            upper,
          ),
          prepared.lowerRotation,
        );
      const joint: IAutoMovieJointPose = {
        bone: lowerBone,
        ...decomposeLower(lower),
      };
      const result: AutoMovieEngineMotionDistalTwist.IResult | null =
        twist === null
          ? null
          : twist({
              joint,
              effector: effectorHeld,
              above,
              rotation,
              ...(near?.twist === undefined ? {} : { reference: near.twist }),
              readArticulated: (): IAutoMovieQuaternion => composeLower(joint),
              readUntwisted: (): IAutoMovieQuaternion =>
                composeLower({ ...joint, twist: untwisted }),
              readHeldRotation: (): IAutoMovieQuaternion => heldRotation,
              readHeldInverse: (): IAutoMovieQuaternion => heldInverse,
            });
      const projected: AutoMovieEngineMotionDistalTwist.IProjection | undefined =
        result?.projection;
      const mid: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        above,
        composeLower(result === null ? clampLower({ ...joint }) : result.joint),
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
   * The hinged chain's candidate: `prepareHingedArmArticulation`'s swivel sweep with
   * each candidate decomposed through the prepared clinical domains, scored first
   * by the rig's ROM overshoot plus the request's `obstruction` of the
   * candidate's mid and end joints, and then by one continuous cost: the
   * requested effector rotation's error in degrees (when one is requested), plus
   * two degrees per unit of the mid joint's swing away from the bend hint's side
   * of the root-to-target axis (`1 - cos`; without a hint, the side the posed
   * hinge already bends toward, see `preparePosedHingeSwing`), plus, when the request
   * carries a `referencePose` (a grid-free reference such as the solution at a
   * contact event, never the previous frame, so a pose stays a pure function of
   * time), the degrees the root and mid joints turn away from it, with the
   * clinical effort as a vanishing tie-break. The cost is continuous in the
   * target, so the chosen swivel moves continuously as a target moves and jumps
   * only where two separate minima tie exactly; the reference term then decides
   * the tie toward the reference's side. The weights are provisional, as no
   * source fixes them. Under this continuous cost the cold fit starts in closed
   * form: without a requested rotation at the side term's peak, the pole of
   * two-bone IK (`hingedChainSide.preparePeak`), which alone answers when no reference
   * or obstruction is asked; with one, at the swivel needing the least end-joint
   * articulation (`prepareHingedRotationStart`, or `prepareHingedTwistStart` on a limb whose
   * mid segment twists distally). It searches locally and keeps a legal result
   * whose rotation is met; the full sweep runs otherwise and when the limb has no
   * side. Before either, a requested rotation on a limb without distal twist
   * whose end joint has one immobile axis (an ankle) is answered with no search:
   * such a joint takes the rotation only where the rotation demanded of it reads
   * that axis neutral, at most two swivels a bend branch in closed form
   * (`prepareImmobileAxisSwivels`), and the best of them under the same score is the fit
   * when it is legal and the rotation is met. A limb whose mid segment twists
   * distally (an arm) offers one candidate the same way: the swivel nearest the
   * hint's pole that its end joint's box (`prepareDistalEndSwivelArcs`) and its mid
   * segment's twist range (`AutoMovieEngineDistalTwistSwivelRange`) both admit, an interval end
   * in closed form (`prepareDistalEndSwivelNearest`); with a reference pose, the box's
   * alone, since the reference's turn then ranks beside the hint. Where that
   * candidate does not answer, the sweep is bounded from below by the least the
   * end joint must miss the rotation by at each swivel (`prepareDistalEndSwivelMiss`)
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
   * seed's (`prepareHingedSwivelFeasible`) and the admitted arc overlapping its seed's,
   * and reports an interval's vanishing instead of jumping to another. A cold fit
   * with no obstruction whose root's box refuses every swivel (a hip whose
   * flexion the target takes past its range on the whole swivel circle) has no
   * legal candidate: its least overshoot is searched for from the swivels at
   * which each limit of the box is least violated (`prepareBoxLeastSwivels`, Tolani,
   * Goswami and Badler 2000, section 3.2.3), not by the sweep.
   * @param source The fit request without its target, with merged axes.
   * @param prepared The chain's preparation.
   * @param axes The mid bone's axes; its flexion is the hinge.
   * @param rotation A requested effector rotation, ranked before the hint's side
   * when given.
   * @param rig The rig of the same unchanged source workspace, carrying the upper
   * joint's prepared swing region; source-only basis, reference, hinge range
   * and posed swing are shared, while every candidate score and callback
   * remains target-local.
   * @returns The reader of a target with its seeds: the candidate, or null for a
   * degenerate chain.
   */
  export function prepareFitHingedChainCandidate(
    source: Omit<IAutoMovieFitChainToTargetProps, "target">,
    prepared: IAutoMoviePreparedChainPlant,
    axes: IAutoMovieJointAxes,
    rotation: IAutoMovieQuaternion | undefined,
    rig: IHingedChainFitRig,
  ): (goal: IHingedChainGoal) => IAutoMovieSolvedChainPlant | null {
    const { obstruction, referencePose, strain } = source;
    const turn: IHingedRotationError | null =
      rotation === undefined
        ? null
        : prepareFitHingedRotationError(
            source,
            prepared,
            axes,
            rotation,
            rig,
          );
    const root: IAutoMovieVector3 = prepared.upper.worldPosition;

    // Across the line from the root along a unit axis.
    function across(
      axis: IAutoMovieVector3,
      p: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(p, root);
      return AutoMovieEngineVector3.subtract(
        v,
        AutoMovieEngineVector3.scale(axis, AutoMovieEngineVector3.dot(v, axis)),
      );
    }
    const hintPoint: IAutoMovieVector3 =
      source.bend ??
      AutoMovieEngineVector3.subtract(
        root,
        preparePosedHingeSwing(source, prepared, axes)(source.pose),
      );

    // The mid joint's offset across the root-to-target axis at a swivel of a
    // branch whose root rotation `upper` gives, read by the side bound and pole.
    const offsetOf =
      (
        axis: IAutoMovieVector3,
        upper: (swivel: number) => IAutoMovieQuaternion,
      ): ((swivel: number) => IAutoMovieVector3) =>
      (swivel: number): IAutoMovieVector3 =>
        across(
          axis,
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

    // How far the mid joint's offset leaves the hint's side, weighing as it
    // leaves the line to the target: a straight limb has no side, and a
    // rounding-sized offset's direction must not rank swivels.
    function awayFrom(
      axis: IAutoMovieVector3,
      side: IAutoMovieVector3,
      mid: IAutoMovieVector3,
    ): number {
      const offset: IAutoMovieVector3 = across(axis, mid);
      const off: number = AutoMovieEngineVector3.length(offset);
      return off >= 1e-12
        ? (1 -
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.scale(offset, 1 / off),
              side,
            )) *
            Math.min(1, off / hingedChainSide.SIDED)
        : 0;
    }

    // Each basis is admitted and normalized once for the whole sweep; the
    // candidates differ only in their rotation.
    const upperBasis: IAutoMovieJointAxes = rig.basis(
      source.chain.upper,
      "decomposeJointRotation axes",
    );
    const lowerBasis: IAutoMovieJointAxes = rig.basis(
      source.chain.lower,
      "decomposeJointRotation axes",
    );
    const upperFrame: IAutoMovieRestFrame | undefined =
      source.restFrames?.[source.chain.upper];
    const lowerFrame: IAutoMovieRestFrame | undefined =
      source.restFrames?.[source.chain.lower];
    const distal: boolean = lowerBasis.twistPlacement === "distal";
    const scoreUpper: (
      q: IAutoMovieQuaternion,
    ) => AutoMovieEngineKinematicsJointRotation.IScore =
      AutoMovieEngineKinematicsJointRotation.prepareScoreDecomposedJointRotation(
        upperBasis,
        upperFrame,
        prepared.upperDomain,
      );
    const decomposeLower: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieResolvedJointAngles =
      AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
        lowerBasis,
        lowerFrame,
        prepared.lowerDomain,
      );

    // The root's angles with the overshoot the decomposition's chart choice
    // scored for them (`prepareScoreDecomposedJointRotation`), the root's gate
    // sum where its constraint is ungated.
    function decomposed(upper: IAutoMovieQuaternion): IHingedAngles {
      const { angles, overshoot }: AutoMovieEngineKinematicsJointRotation.IScore =
        scoreUpper(upper);
      return {
        joint: {
          bone: source.chain.upper,
          flexion: angles.flexion,
          abduction: angles.abduction,
          twist: angles.twist,
        },
        overshoot,
      };
    }
    const upperReference: IAutoMovieQuaternion | null = rig.reference(
      source.chain.upper,
    );
    const lowerReference: IAutoMovieQuaternion | null = rig.reference(
      source.chain.lower,
    );

    // The reference's weight; a negative one is refused by each solve
    // (`IRig.referenceWeight`).
    const anchor: number = source.referenceWeight ?? 1;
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
    ) => number = rig.overshoot(source.chain.upper);

    // A root gated by swing and twist reads its range on the candidate's own
    // rotation where the angles are decomposed on the range's own basis and
    // rest frame (`prepareReadsSwingTwistFrame`), so the scan composes nothing
    // back.
    const upperConstraint: IAutoMovieJointConstraint | null =
      prepared.upperDomain.constraint;
    const upperRange: IAutoMovieJointRotationFrame | undefined =
      upperConstraint === null ||
      upperConstraint.swingTwist === undefined ||
      upperConstraint.swingTwist === null
        ? undefined
        : AutoMovieEngineSwingTwistRange.of(source.chain.upper);
    const upperRotated: boolean =
      upperRange !== undefined &&
      prepareReadsSwingTwistFrame(upperRange)(upperBasis, upperFrame);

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
      !upperRotated || strain === undefined
        ? null
        : rig.rotatedOvershoot(source.chain.upper);
    const lowerOvershoot: (joint: IAutoMovieJointPose) => number =
      rig.overshoot(source.chain.lower);

    // What depends on the mid rotation alone.
    function midOf(lower: IAutoMovieQuaternion): IHingedMid {
      const read: IAutoMovieResolvedJointAngles = decomposeLower(lower);
      const joint: IAutoMovieJointPose = {
        bone: source.chain.lower,
        flexion: read.flexion,
        abduction: read.abduction,
        twist: read.twist,
      };
      return {
        joint,
        overshoot: lowerOvershoot(joint),
        effort: AutoMovieEngineKinematics.clinicalDeviation({
          flexion: joint.flexion ?? 0,
          abduction: joint.abduction ?? 0,
          twist: joint.twist ?? 0,
        }),
        turned: apart(lower, lowerReference),
      };
    }
    const range: IFitHingedChainCandidateRange | null = rig.hingeRange(
      (): IFitHingedChainCandidateRange | null =>
        readHingeRange({ ...source, target: root }, prepared, axes, lowerBasis),
    );

    // The chart choice scores an ungated root by the gate's own sum on the
    // same constraint the root's scorer reads, so that sum is its overshoot.
    const scoredByChart: boolean =
      !upperRotated &&
      rig.domain(source.chain.upper).constraint ===
        prepared.upperDomain.constraint;

    // What a candidate reads besides the hint's side: its root's angles, its
    // mid joint's place, its overshoot, effort and turn from the reference.
    // A root whose range reads its rotation leaves its angles unread unless
    // the caller needs them at once (`full`).
    function reading(
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      sided: boolean,
      full: boolean,
    ): IHingedReading;
    function reading(
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      sided: boolean,
      full: boolean,
      legalOnly: boolean,
    ): IHingedReading | null;
    function reading(
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      sided: boolean,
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
        legalOnly && obstruction === undefined
          ? jointOvershoot()
          : undefined;
      if (admitted !== undefined && admitted !== 0) return null;

      // Task priority reads no hint midpoint. A reference also replaces its
      // strain callback, leaving world frames only to rotation or obstruction.
      const needsMid: boolean =
        obstruction !== undefined ||
        (strain === undefined && sided);
      const needsAbove: boolean =
        obstruction !== undefined ||
        turn !== null ||
        (strain !== undefined && referencePose === undefined);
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
        obstruction === undefined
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
        obstruction === undefined
          ? 0
          : obstruction(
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
            ? anchor * (apart(upper, upperReference) + known.turned)
            : 0,
        midTurn: known.turned,
      };
    }

    // Where the mid segment points in the requested rotation's frame at a
    // swivel of a branch (`AutoMovieEngineDistalEndSwivelReadings`), read by the
    // closed-form candidate and by the sweep's bound alike.
    const length: number = AutoMovieEngineVector3.length(
      prepared.effectorOffset,
    );
    const along: IAutoMovieVector3 | null =
      length > 1e-12
        ? AutoMovieEngineVector3.scale(prepared.effectorOffset, 1 / length)
        : null;
    const end: IHingedEnd = prepareHingedEnd(source, rig);
    const back: IAutoMovieQuaternion | null =
      rotation === undefined
        ? null
        : AutoMovieEngineQuaternion.inverse(
            AutoMovieEngineQuaternion.normalize(rotation),
          );

    // The mid bone's world rotation at a swivel's pose.
    function lowerWorldOf(
      at: AutoMovieEngineHingedArmSwivel.IPoseResult,
    ): IAutoMovieQuaternion {
      return AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            prepared.upper.worldRotation,
            at.upper,
          ),
          prepared.lowerRotation,
        ),
        at.lower,
      );
    }
    const pointing =
      (posed: IHingedPoser): ((swivel: number) => IAutoMovieVector3) =>
      (swivel: number): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(
          back!,
          AutoMovieEngineQuaternion.rotateVector(
            lowerWorldOf(posed(swivel)),
            along!,
          ),
        );
    const pointed: AutoMovieEngineDistalEndSwivelReadings.IProps | null =
      along === null
        ? null
        : {
            basis: end.basis,
            frame: end.frame,
            constraint: end.constraint,
            axis: AutoMovieEngineQuaternion.rotateVector(
              end.restInverse,
              along,
            ),
          };

    // Whether the hand's rotation error has a closed-form lower bound: a
    // requested rotation on a limb whose mid segment twists distally about
    // the line to its end, so that no twist moves where the segment points
    // (the bound's premise; a twist axis off that line by an angle would move
    // the direction by up to twice it).
    const missed: boolean =
      rotation !== undefined &&
      along !== null &&
      distal &&
      Math.abs(
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.normalize(lowerBasis.twist),
          along,
        ),
      ) >
        1 - 1e-9;

    // The swivels of a branch at which the requested rotation reads the end
    // joint's immobile axis neutral (`prepareImmobileAxisSwivels`): the
    // closed-form candidates of a cold fit and the start of a continued one.
    const immobile:
      | ((
          rotation: (swivel: number) => IAutoMovieQuaternion,
        ) => number[] | null)
      | null =
      rotation === undefined || distal
        ? null
        : AutoMovieEngineKinematics.prepareImmobileAxisSwivels({
            basis: end.basis,
            frame: end.frame,
            constraint: end.constraint,
          });
    function immobileRoots(posed: IHingedPoser): number[] | null {
      return immobile!((swivel: number): IAutoMovieQuaternion =>
        AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            end.restInverse,
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(lowerWorldOf(posed(swivel))),
              rotation!,
            ),
          ),
        ),
      );
    }

    // A branch's arcs of swivels the end joint's box refuses, kept `INSIDE`
    // the box (`prepareDistalEndSwivelArcs`), read by the closed-form candidate,
    // the continued fit's start and the shown test alike. Null where the mid
    // segment has no direction.
    const boxArcs:
      | ((
          direction: (swivel: number) => IAutoMovieVector3,
        ) => IAutoMovieSwivelArcs.IArc[] | "all" | null)
      | null =
      pointed === null || back === null || !distal
        ? null
        : AutoMovieEngineKinematics.prepareDistalEndSwivelArcs({
            ...pointed,
            margin: -INSIDE_SWIVEL,
          });
    function arcsOf(
      posed: IHingedPoser,
    ): IAutoMovieSwivelArcs.IArc[] | "all" | null {
      return boxArcs === null ? null : boxArcs(pointing(posed));
    }

    // A branch's twist-range reading (`prepareDistalTwistRange`), read by the
    // closed-form candidate and by the sweep's bound alike.
    const twistRange: ReturnType<typeof prepareDistalTwistRange> | null =
      rotation === undefined || !distal
        ? null
        : prepareDistalTwistRange({
            prepared,
            axis: lowerBasis.twist,
            frame: lowerFrame?.twist,
            flexion: end.basis.flexion,
            fixed: rig.distalTwist(),
          });
    function twisting(
      posed: IHingedPoser,
    ): AutoMovieEngineDistalTwistSwivelRange.IRange | null {
      return twistRange!({ posed, rotation: rotation! });
    }

    // The twist range's own lower bound of the rotation's miss on a branch;
    // null when either joint's analysis does not apply. Read only where
    // `missed` holds, so the mid segment's twist axis lies along it.
    const endReadings: AutoMovieEngineDistalEndSwivelReadings.IReader | null =
      missed ? AutoMovieEngineDistalEndSwivelReadings.prepare(pointed!) : null;

    // The rectangle's sense: the end joint's rest carries its twist axis
    // onto the mid segment's direction or its opposite (`read.sense`), and
    // the mid segment's own twist axis runs along that direction or
    // against it.
    const forward: 1 | -1 =
      along !== null &&
      AutoMovieEngineVector3.dot(lowerBasis.twist, along) > 0
        ? 1
        : -1;
    function twistMiss(posed: IHingedPoser): IHingedMiss | null {
      const range: AutoMovieEngineDistalTwistSwivelRange.IRange | null =
        twisting(posed);
      if (range === null || endReadings === null) return null;
      const read: AutoMovieEngineDistalEndSwivelReadings.IReadings =
        endReadings(pointing(posed));
      return range.miss(
        read.abduction ?? [-90, 90],
        read.sense === forward ? 1 : -1,
      );
    }

    // A branch's certified lower bound of the rotation's miss, read by the
    // sweep's bound and by the pole start's certificate alike.
    // The miss is bounded twice, by what the end joint's box cannot take of
    // where the mid segment points (`prepareDistalEndSwivelMiss`) and by what
    // the mid segment's twist range cannot take of the twist left to it
    // (`AutoMovieEngineDistalTwistSwivelRange`'s miss): a rotation no swivel
    // meets fails one or the other at every swivel, and the greater of two lower
    // bounds is one.
    const boxMiss:
      | ((
          direction: (swivel: number) => IAutoMovieVector3,
        ) => IHingedMiss | null)
      | null = missed
      ? AutoMovieEngineKinematics.prepareDistalEndSwivelMiss(pointed!)
      : null;
    function missOf(posed: IHingedPoser): IHingedMiss | null {
      const boxed: IHingedMiss | null = boxMiss!(pointing(posed));
      const twisted: IHingedMiss | null =
        boxed === null ? null : twistMiss(posed);
      return boxed === null || twisted === null
        ? boxed
        : (low: number, high: number): number =>
            Math.max(boxed(low, high), twisted(low, high));
    }

    // Whether the two end joints show the requested rotation at a swivel of a
    // branch, in closed form: the swivel lies outside every arc the end joint's
    // box refuses, with `INSIDE` to spare (`prepareDistalEndSwivelArcs`), and the
    // twist the rotation leaves the mid segment exists and lies inside its range
    // (`AutoMovieEngineDistalTwistSwivelRange.IRange.admits`). That twist is then one of
    // the roots the distal twist's solve reads among its candidates, and the end
    // joint's demand at it lies inside its box, which its projection returns as
    // it is: the measured error is rounding, in the first bucket of any
    // tolerance. False where either analysis does not apply; prepared once a
    // branch.
    function showing(posed: IHingedPoser): (swivel: number) => boolean {
      const arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null = arcsOf(posed);
      const twist: AutoMovieEngineDistalTwistSwivelRange.IRange | null =
        arcs === null || arcs === "all" ? null : twisting(posed);
      return arcs === null || arcs === "all" || twist === null
        ? (): boolean => false
        : (at: number): boolean => {
            const turned: number = at - 360 * Math.floor(at / 360);
            for (const arc of arcs)
              if (arc.from <= turned && turned <= arc.to) return false;
            return twist.admits(at);
          };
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
      (upperReference !== null || lowerReference !== null);
    const certifying: boolean = strain !== undefined && missed;

    // The root's feasible swivels on a branch (`prepareHingedSwivelFeasible`):
    // the intervals its limits leave, in closed form, the frame its overshoot
    // reads it in without a rig.
    const rootJoint: AutoMovieEngineKinematics.ISwivelJoint = {
      basis: upperBasis,
      frame: upperFrame,
      constraint: prepared.upperDomain.constraint,
      joint:
        rig.upperRange ??
        AutoMovieEngineSwingTwistRange.of(source.chain.upper),
    };
    const feasible: (
      rotation: (swivel: number) => IAutoMovieQuaternion,
    ) => IAutoMovieSwivelArcs.IArc[] | "all" =
      AutoMovieEngineKinematics.prepareHingedSwivelFeasible(rootJoint);
    function feasibleOf(
      posed: IHingedPoser,
    ): IAutoMovieSwivelArcs.IArc[] | "all" {
      return feasible(
        (swivel: number): IAutoMovieQuaternion => posed(swivel).upper,
      );
    }

    // A continued seed kept inside the root's limits (Tolani, Goswami and
    // Badler 2000, section 3.2.3): the seed itself where a feasible interval
    // holds it, else the nearer end of the feasible interval overlapping the
    // seed's own (`IAutoMovieSwivelSeed.feasible`), the same connected
    // interval moved by the target. Where none overlaps it, the interval
    // vanished: null, reported (`IAutoMovieSwivelSeed.vanished`). A seed with
    // no interval of its own stays where it is.
    function feasibleStart(
      near: IAutoMovieSwivelNear,
      posed: IHingedPoser,
      swivel: number,
    ): number | null {
      const held: IAutoMovieSwivelArcs.IArc | undefined = near.feasible;
      if (held === undefined) return swivel;
      const arcs: IAutoMovieSwivelArcs.IArc[] | "all" = feasibleOf(posed);
      if (
        arcs === "all" ||
        AutoMovieEngineSwivelArcs.prepareHolding(arcs)(swivel) !== null
      )
        return swivel;
      for (const next of arcs) {
        if (!overlappingArcs(next, held)) continue;
        const shift: number =
          360 * Math.round(((next.from + next.to) / 2 - swivel) / 360);
        const from: number = next.from - shift;
        const to: number = next.to - shift;
        return Math.abs(from - swivel) <= Math.abs(to - swivel) ? from : to;
      }
      return null;
    }

    // A requested rotation on a limb whose mid segment twists distally is
    // continued in the arc of swivels its seed was admitted in, where the end
    // joint's box and the mid segment's twist range both admit the rotation
    // (Tolani, Goswami and Badler 2000, section 3.2.4): the start itself while
    // the arc still holds it, else the admitted swivel nearest it
    // (`prepareDistalEndSwivelNearest`) only where that swivel's arc overlaps
    // the seed's. Where none does, the arc vanished: null, reported, and
    // unreached as well where the nearest swivel is the box's alone, which
    // `prepareDistalEndSwivelNearest` returns only when no swivel admits the
    // rotation. A seed admitted in no arc follows an admitted swivel only
    // within the refinement's own bracket (`AutoMovieEngineHingedArmSwivel.reach`).
    function admittedStart(
      near: IAutoMovieSwivelNear,
      posed: IHingedPoser,
      swivel: number,
    ): IHingedStart {
      const arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null = arcsOf(posed);
      if (arcs === null) return startAt(swivel);
      const range: AutoMovieEngineDistalTwistSwivelRange.IRange | null =
        twisting(posed);
      const start: number | null =
        AutoMovieEngineKinematics.prepareDistalEndSwivelNearest(
          arcs,
          range,
        )(swivel);
      if (start === null || start === swivel) return startAt(swivel);
      const held: IAutoMovieSwivelArcs.IArc | undefined = near.admitted;
      if (held === undefined) {
        const turn: number = start - swivel;
        return startAt(
          Math.abs(turn - 360 * Math.round(turn / 360)) <=
            AutoMovieEngineHingedArmSwivel.reach(near)
            ? start
            : swivel,
        );
      }
      const around: IAutoMovieSwivelArcs.IArc | null =
        prepareDistalEndSwivelAdmitted(arcs, range)(start);

      // The interval around an admitted swivel always exists (resolution 0),
      // so none here means the start is not admitted: no swivel is.
      return around !== null && overlappingArcs(around, held)
        ? startAt(start)
        : { swivel: null, vanished: true, unreached: around === null };
    }

    // On a limb whose mid segment takes no distal twist and whose end joint
    // has an immobile axis (an ankle), the requested rotation holds only at
    // that axis's roots, at most two swivels a branch in closed form
    // (`prepareImmobileAxisSwivels`, Tolani, Goswami and Badler 2000, section
    // 3.2.3: an end-joint limit is a sinusoid of the swivel): the root nearest
    // the start, so a knee keeps the side the seed chose.
    function rootStart(posed: IHingedPoser, swivel: number): number {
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
      near: IAutoMovieSwivelNear,
      posed: IHingedPoser,
      swivel: number,
    ): IHingedStart {
      const kept: number | null = feasibleStart(near, posed, swivel);
      if (kept === null)
        return { swivel: null, vanished: true, unreached: false };
      const start: IHingedStart =
        rotation === undefined
          ? startAt(kept)
          : distal
            ? admittedStart(near, posed, kept)
            : startAt(strain === undefined ? rootStart(posed, kept) : kept);
      const turned: number | null = start.swivel;
      if (turned === null || turned === kept || near.feasible === undefined)
        return start;
      const arcs: IAutoMovieSwivelArcs.IArc[] | "all" = feasibleOf(posed);
      return arcs === "all" ||
        AutoMovieEngineSwivelArcs.prepareHolding(arcs)(turned) !== null
        ? start
        : startAt(kept);
    }

    // The root's box, or its swing-twist range, refuses swivels its overshoot
    // can only score above zero, so the sweep spares them
    // (`prepareBoxExcludedSwivels`). The range is read in the frame the root's
    // overshoot reads it in without a rig.
    const excluded: (
      rotation: (swivel: number) => IAutoMovieQuaternion,
    ) => (low: number, high: number) => boolean =
      AutoMovieEngineKinematics.prepareBoxExcludedSwivels(rootJoint);

    // Where that refusal covers every swivel no candidate is legal, and the
    // least overshoot starts from the swivels at which each limit of the
    // root's box is least violated (`prepareBoxLeastSwivels`). An obstruction
    // adds a term those limits do not bound, so such a fit keeps the sweep.
    const least:
      | ((rotation: (swivel: number) => IAutoMovieQuaternion) => number[] | null)
      | null =
      obstruction === undefined
        ? AutoMovieEngineKinematics.prepareBoxLeastSwivels({
            basis: upperBasis,
            frame: upperFrame,
            constraint: prepared.upperDomain.constraint,
          })
        : null;

    // The swivel a requested rotation starts from: a mid segment that twists
    // distally (a forearm) turns about its own axis for free, so its start
    // leaves the end joint the least swing (`prepareHingedTwistStart`).
    const rotationStart: ((posed: IHingedPoser) => number | null) | null =
      rotation === undefined
        ? null
        : distal
          ? prepareHingedTwistStart(prepared)(rotation)
          : prepareHingedRotationStart(prepared)(rotation);

    // Where the rotation's certified miss exceeds the joints' tolerance over
    // every step of a branch's turn, no swivel of the branch is met: the
    // measured error is never below that miss, so the pole start, accepted only
    // when met, is not run.
    function unmet(posed: IHingedPoser): boolean {
      const miss: IHingedMiss | null = missOf(posed);
      if (miss === null) return false;
      for (
        let low: number = 0;
        low < 360;
        low += AutoMovieEngineHingedArmSwivel.STEP
      )
        if (
          miss(low, low + AutoMovieEngineHingedArmSwivel.STEP) <=
          AutoMovieEngineRomTolerance
        )
          return false;
      return true;
    }
    const referenced: ReturnType<typeof prepareHingedReferenceInterval> =
      prepareHingedReferenceInterval(upperReference, anchor);

    // The hint side's peak on a branch, the pole of two-bone IK.
    function prepareSidePeak(
      axis: IAutoMovieVector3,
      side: IAutoMovieVector3,
    ): (posed: IHingedPoser) => number | null {
      const peak: (
        offset: (swivel: number) => IAutoMovieVector3,
      ) => number | null = hingedChainSide.preparePeak(side);
      return (posed: IHingedPoser): number | null =>
        peak(
          offsetOf(
            axis,
            (swivel: number): IAutoMovieQuaternion => posed(swivel).upper,
          ),
        );
    }

    // A branch's lower bound of the score's deviation.
    function prepareBound(
      axis: IAutoMovieVector3,
      side: IAutoMovieVector3 | null,
    ): (
      upper: (swivel: number) => IAutoMovieQuaternion,
      posed: IHingedPoser,
    ) => IHingedMiss {
      const sideBound: ReturnType<typeof hingedChainSide.prepareBound> | null =
        side === null || strain !== undefined
          ? null
          : hingedChainSide.prepareBound(side);
      return (
        upper: (swivel: number) => IAutoMovieQuaternion,
        posed: IHingedPoser,
      ): IHingedMiss => {
        const sided: IHingedMiss | null =
          sideBound === null ? null : sideBound(offsetOf(axis, upper));
        const miss: IHingedMiss | null = missed ? missOf(posed) : null;
        const geometric: IHingedMiss =
          sided === null
            ? (miss ?? ((): number => 0))
            : miss === null
              ? sided
              : (low: number, high: number): number =>
                  sided(low, high) + miss(low, high);
        return anchored
          ? referenced(
              geometric,
              upper,
              lowerReference === null
                ? 0
                : apart(posed(0).lower, lowerReference),
            )
          : geometric;
      };
    }

    // A distal twist carries the hand's turn about the forearm, so the wrist's
    // two angles are read off where the forearm points and each bound of its box
    // is an arc of swivels (`prepareDistalEndSwivelArcs`): the candidate is the
    // swivel inside the box nearest the hint's pole, or the least-swing start
    // without a hint. The forearm's own twist range admits an interval of
    // swivels too (`AutoMovieEngineDistalTwistSwivelRange`): the candidate is the
    // swivel nearest the desired one that both the box and that range admit. A
    // reference pose weighs a degree of turn from it like a degree of error, so
    // the admissible swivel nearest the pole is not its ranking's choice: such a
    // fit keeps the box's own candidate and the search behind it.
    function prepareClosedDistal(
      sidePeak: ((posed: IHingedPoser) => number | null) | null,
      twistStart: (posed: IHingedPoser) => number | null,
    ): (posed: IHingedPoser) => number[] | null {
      return (posed: IHingedPoser): number[] | null => {
        const arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null = arcsOf(posed);
        if (arcs === null) return null;
        const desired: number | null =
          (sidePeak === null ? null : sidePeak(posed)) ?? twistStart(posed);
        if (desired === null) return null;
        const nearest: number | null =
          AutoMovieEngineKinematics.prepareDistalEndSwivelNearest(
            arcs,
            referencePose !== undefined ? null : twisting(posed),
          )(desired);
        return nearest === null ? null : [nearest];
      };
    }

    // The arc a swivel's requested rotation is admitted in. The answer is
    // refined to the swivel's resolution, so it keeps the admitted arc it lies
    // within that of (`prepareDistalEndSwivelAdmitted`).
    function admittedAt(
      posed: IHingedPoser,
      swivel: number,
    ): IAutoMovieSwivelArcs.IArc | null {
      const arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null = arcsOf(posed);
      return arcs === null
        ? null
        : prepareDistalEndSwivelAdmitted(
            arcs,
            twisting(posed),
            AutoMovieEngineHingedArmSwivel.RESOLUTION,
          )(swivel);
    }
    const rank: (deviation: number) => number = hingedSwivelAhead.prepareRank(
      AutoMovieEngineRomTolerance,
    );
    const geometry: IAutoMovieHingedArmSwivel.IPrepared =
      rig.hingedGeometry() ??
      AutoMovieEngineHingedArmSwivel.prepare({
        midOffset: prepared.lowerOffset,
        midRest: prepared.lowerRotation,
        endOffset: prepared.effectorOffset,
        hinge: axes.flexion,
      })(prepared.upper);

    // The search of a fit with a hint side and of one without.
    const tie: { tie?: number } =
      strain === undefined ? {} : { tie: AutoMovieEngineRomTolerance };
    const searchSided: IHingedSearch =
      AutoMovieEngineKinematics.prepareHingedArmArticulation({
        ...tie,
        ...(strain !== undefined
          ? {}
          : source.placed === true
            ? { placed: true }
            : turn === null &&
                referencePose === undefined &&
                obstruction === undefined
              ? { direct: true }
              : {}),
      });
    const searchSideless: IHingedSearch =
      AutoMovieEngineKinematics.prepareHingedArmArticulation({
        ...tie,
        // With no hint side, reference or obstruction, every actual term is
        // non-negative in the original arithmetic: ROM excess, rotation angle
        // and squared clinical effort. An exact-zero original first candidate
        // cannot be improved, including by the later local refinements.
        ...(strain === undefined &&
        obstruction === undefined &&
        referencePose === undefined
          ? { minimum: { overshoot: 0, deviation: 0 } }
          : {}),
      });

    // A requested rotation on a limb without distal twist, with a hint side:
    // the closed roots of its end joint answer in one pass wherever their order
    // is certain (`prepareFitHingedClosedRoots`); the search answers the rest.
    const closedRoots:
      | ((
          request: fitHingedClosedRoots.IRequest,
        ) => fitHingedClosedRoots.ISolved | null)
      | null =
      rotation !== undefined && strain === undefined && !distal
        ? prepareFitHingedClosedRoots({ prepared, end })
        : null;
    return ({
      target,
      near,
      incumbent,
    }: IHingedChainGoal): IAutoMovieSolvedChainPlant | null => {
      const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        target,
        root,
      );
      if (AutoMovieEngineVector3.length(reach) < 1e-9) return null;
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(reach);
      const hint: IAutoMovieVector3 = across(axis, hintPoint);
      const side: IAutoMovieVector3 | null =
        AutoMovieEngineVector3.length(hint) < 1e-9
          ? null
          : AutoMovieEngineVector3.normalize(hint);
      rig.referenceWeight();
      const goal: IAutoMovieHingedArmSwivel.IPreparedTarget = geometry.target(
        target,
        range ?? undefined,
      );
      function measure(
        upper: IAutoMovieQuaternion,
        lower: IAutoMovieQuaternion,
        above?: IAutoMovieQuaternion,
      ): number {
        return turn!(upper, lower, above, near);
      }
      const sidePeak: ((posed: IHingedPoser) => number | null) | null =
        side === null ? null : prepareSidePeak(axis, side);
      let start: IHingedStart | null = null;
      function search(
        trusting: boolean,
      ): IAutoMovieHingedArticulation | null {
        return (side === null ? searchSideless : searchSided)({
          prepared: goal,
          // A fit of a nearby target continued from its seed refines that seed
          // alone (`IAutoMovieSwivelNear`), from its seed continued along time
          // (`continuedStart`): kept inside the root's feasible interval and the
          // arc the requested rotation is admitted in, never jumping to another.
          ...(near === undefined
            ? {}
            : {
                near,
                nearest: (
                  posed: IHingedPoser,
                  swivel: number,
                ): number | null => {
                  start = continuedStart(near, posed, swivel);
                  return start.swivel;
                },
              }),
          // A swept fit's seed only starts the bounded sweep's stop
          // (`IAutoMovieFitChainToTargetProps.incumbent`).
          ...(near !== undefined || incumbent === undefined
            ? {}
            : { incumbent }),
          // Under the continuous cost every term of the deviation is
          // non-negative, so twice the hint-side term is a lower bound of it; the
          // mid joint circles the root-to-target axis as the swivel turns, so
          // that term is a sinusoid of the swivel, bounded over an interval in
          // closed form (`hingedChainSide.prepareBound`), and the sweep scores
          // only the swivels the bound leaves open (`hingedSwivelBounded`). A
          // requested rotation on a limb whose mid segment twists distally adds
          // the least the end joint must miss it by
          // (`prepareDistalEndSwivelMiss`): where no swivel lets the wrist take
          // the rotation, the fit is a minimisation of that miss, and the bound
          // leaves only the swivels near its minimum to score. Under task
          // priority (a strain) the first key is that rotation error alone, so
          // the miss alone bounds it and the hint's side plays no part: the
          // swivels whose miss lies in a later bucket of the tie than a legal
          // candidate's error are never scored, and the strain is read only
          // among the rest.
          ...((strain === undefined && side !== null) || missed || anchored
            ? { bound: prepareBound(axis, side) }
            : {}),
          // The closed-form start of the local search (`hingedSwivelPole`):
          // without a requested rotation, the side sinusoid's peak, the pole of
          // two-bone IK, which is the whole score's minimiser when no reference
          // or obstruction is asked (`direct`, the clinical effort's 1e-9
          // tie-break aside); with one on a limb whose mid joint takes no distal
          // twist, the swivel that needs the least end-joint articulation
          // (`prepareHingedRotationStart`), accepted only when the rotation is
          // then met. Either way the sweep decides what the local result leaves
          // unmet. A bend that is the place a completed elbow search chose
          // (`IAutoMovieFitChainToTargetProps.placed`) starts the local search at
          // its pole and is answered there when legal, whether or not the
          // rotation is met: the place was searched once, by that search. Where
          // it is not legal, the legal swivel nearest it answers, and a continued
          // fit follows it from its seed
          // (`IAutoMovieEngineKinematicsHingedArmArticulationFixed.placed`).
          ...(strain !== undefined
            ? {}
            : source.placed === true && sidePeak !== null
              ? { pole: sidePeak }
              : rotationStart === null
                ? sidePeak === null
                  ? {}
                  : { pole: sidePeak }
                : {
                    pole: rotationStart,
                    met: (
                      upper: IAutoMovieQuaternion,
                      lower: IAutoMovieQuaternion,
                    ): boolean =>
                      measure(upper, lower) <= AutoMovieEngineRomTolerance,
                    ...(missed ? { unmet } : {}),
                    // An end joint with one immobile axis (an ankle) takes the
                    // rotation only where the rotation demanded of it reads that
                    // axis neutral: at most two swivels a branch, in closed form
                    // (`prepareImmobileAxisSwivels`). A distal twist carries part
                    // of the demand in the mid segment instead, so it keeps the
                    // search.
                    closed: distal
                      ? prepareClosedDistal(sidePeak, rotationStart)
                      : immobileRoots,
                  }),
          excluded,
          ...(least === null ? {} : { least }),
          ...(trusting ? { certify: showing } : {}),
          score: (
            upper: IAutoMovieQuaternion,
            lower: IAutoMovieQuaternion,
            swivel: number,
            certified: ((swivel: number) => boolean) | undefined,
          ): IFitHingedChainCandidateScoreResult => {
            const {
              mid,
              above,
              lowerWorld,
              effort,
              overshoot,
              turned,
              midTurn,
            }: IHingedReading = reading(upper, lower, side !== null, false);
            if (strain !== undefined)
              return {
                overshoot,
                deviation: 0,
                ...(turn === null
                  ? {}
                  : {
                      exact: (): number =>
                        certified?.(swivel) === true
                          ? 0
                          : measure(upper, lower, above),
                    }),
                // A reference pose keeps its side through a stroke, so its turn
                // decides before the strain; without one the strain decides.
                tiebreak: (): number =>
                  referencePose === undefined
                    ? strain(
                        upper,
                        lower,
                        lowerWorld ??
                          AutoMovieEngineQuaternion.multiply(above!, lower),
                      )
                    : anchor * (apart(upper, upperReference) + midTurn),
              };
            const away: number =
              side === null ? 0 : awayFrom(axis, side, mid!);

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
                measure(upper, lower, above) +
                2 * away +
                turned +
                1e-9 * effort,
            };
          },
        });
      }
      if (closedRoots !== null && side !== null) {
        const rooted: fitHingedClosedRoots.ISolved | null = closedRoots({
          geometry: goal,
          near,
          rotation: rotation!,
          score: (
            upper: IAutoMovieQuaternion,
            lower: IAutoMovieQuaternion,
          ): fitHingedClosedRoots.IScore | null => {
            const read: IHingedReading | null = reading(
              upper,
              lower,
              true,
              true,
              true,
            );
            if (read === null) return null;
            const away: number = awayFrom(axis, side, read.mid!);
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
      const trusted: IAutoMovieHingedArticulation | null = search(certifying);
      const solved: IAutoMovieHingedArticulation | null =
        trusted !== null &&
        certifying &&
        rank(measure(trusted.upper, trusted.lower)) !== rank(trusted.deviation)
          ? search(false)
          : trusted;
      if (solved === null) return null;

      // The answer's branch at its swivel: the feasible arc holding it and the
      // arc its requested rotation is admitted in, which the seed carries for
      // the fit continuing it.
      const posed: IHingedPoser = goal.pose(
        goal.branches()![solved.branch]!.theta,
      );
      const arcs: IAutoMovieSwivelArcs.IArc[] | "all" = feasibleOf(posed);
      const feasibleArc: IAutoMovieSwivelArcs.IArc | null =
        arcs === "all"
          ? null
          : AutoMovieEngineSwivelArcs.prepareHolding(arcs)(solved.swivel);
      const admittedArc: IAutoMovieSwivelArcs.IArc | null =
        rotation === undefined || !distal
          ? null
          : admittedAt(posed, solved.swivel);
      const { vanished, unreached }: IHingedStart =
        start ?? startAt(solved.swivel);
      return {
        hinge: prepared.hinge,
        upper: decomposed(solved.upper).joint,
        lower: midOf(solved.lower).joint,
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
    };
  }
}

/*
 * A hinged chain's own geometry: bone-local offsets, the mid rest and the hinge.
 */
function hingedGeometryOf(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  prepared: IAutoMoviePreparedChainPlant,
): AutoMovieEngineHingedArmSwivel.IChain {
  return {
    midOffset: prepared.lowerOffset,
    midRest: prepared.lowerRotation,
    endOffset: prepared.effectorOffset,
    hinge: (
      source.jointAxes?.[source.chain.lower] ?? AutoMovieEngineDefaultJointAxes
    ).flexion,
  };
}

/*
 * Prepare the swivel geometry of a chain toward each of its requests.
 */
function prepareHingedChainPosed(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  prepared: IAutoMoviePreparedChainPlant,
): IHingedChainPosed {
  const geometry: IAutoMovieHingedArmSwivel.IPrepared =
    AutoMovieEngineHingedArmSwivel.prepare(hingedGeometryOf(source, prepared))(
      prepared.upper,
    );
  return (
    at: prepareHingedChainSource.IPrepared,
  ): IAutoMovieHingedArmSwivel.IPreparedTarget =>
    geometry.target(at.chain.target, at.chain.range);
}

/*
 * The bend branch a request takes: the asked one, clamped to those it has.
 */
function branchOf(
  at: prepareHingedChainSource.IPrepared,
  branch: number,
): number {
  return Math.min(Math.max(0, Math.round(branch)), at.branches.length - 1);
}

/*
 * Prepare a hinged two-bone chain posed at a prescribed swivel and bend branch,
 * with no search, score or continuation: the closed-form articulation a caller
 * that chooses its own swivel (an arm trajectory) evaluates.
 *
 * The request is the fit's own (`IFitChainToTargetProps`); its `near`'s swivel
 * and branch, `strain`, reference and bend hint are not read, since the swivel
 * is given, while the `near`'s twist, read from the caller's twist curve, is
 * placed by the final orientation (`IAutoMovieSwivelSeed.twist`) and never
 * solved. Its `obstruction` is read once, at the placed
 * mid and end joints, exactly as the hinged fit reads a candidate
 * (`prepareFitHingedChainCandidate`), so a caller can tell a placement that
 * passes through what the fit keeps clear of. The hinge angle of the chosen
 * branch comes from the span (the swivel geometry's branches, each stopped on
 * the legal shell when the target lies outside the hinge's range), the root is
 * aimed and turned by the swivel (its pose), both joints are decomposed through
 * the fit's own clinical domains and clamped by its ROM clamp, and a requested
 * effector rotation is laid by the fit's own final orientation
 * (`prepareOrientChainEffector`: the distal twist split and the end joint's
 * range projection), the tail of the hinged fit for one candidate.
 *
 * The same swivel's joint angles before the range of motion applies are
 * `IHingedChainPlacer.free`'s, read without placing the chain.
 * Parameter prepared: The prepared hinged source.
 * Parameter posedAt: Its swivel geometry.
 * Parameter proximal: Its root and mid joints' angles.
 * Returns: A reader of the request's `near` and `obstruction`, its prepared
 * target, the swivel, degrees, in the frame `IAutoMovieSwivelNear` and the fit's
 * seeds use, and the bend branch, 0 or 1, clamped to the branches the target
 * has: the posed chain, its seed, the shortfall from the target on the legal
 * shell, metres, whether the range of motion moved a joint off the swivel's
 * pose, and the obstruction's reading there.
 */
function prepareHingedChainPlace(
  { workspace, prepared }: prepareHingedChainSource.ISource,
  posedAt: IHingedChainPosed,
  proximal: IProximalAngles,
): IPlaceHingedChain {
  // Whether the range of motion moved a joint off the swivel's own pose, which
  // moves the end joint off the target.
  function moved(a: IAutoMovieJointPose, b: IAutoMovieJointPose): boolean {
    return (
      Math.abs((a.flexion ?? 0) - (b.flexion ?? 0)) > 1e-9 ||
      Math.abs((a.abduction ?? 0) - (b.abduction ?? 0)) > 1e-9 ||
      Math.abs((a.twist ?? 0) - (b.twist ?? 0)) > 1e-9
    );
  }
  return (
    {
      near,
      obstruction,
    }: Pick<IAutoMovieFitChainToTargetProps, "near" | "obstruction">,
    at: prepareHingedChainSource.IPrepared,
    swivel: number,
    branch: number,
  ): AutoMovieEngineMotionKinematics.IHingedChainPlacement => {
    const index: number = branchOf(at, branch);
    const stop: IAutoMovieHingedArmSwivel.IStop = at.branches[index]!;
    const posed: AutoMovieEngineHingedArmSwivel.IPoseResult = posedAt(at).pose(
      stop.theta,
    )(swivel);
    const unclamped: IProximal = proximal(posed);
    const upper: IAutoMovieJointPose = workspace.clampUpper(unclamped.upper);
    const lower: IAutoMovieJointPose = workspace.clampLower(unclamped.lower);

    // The obstruction at the swivel's own mid and end joints in world space,
    // composed as the hinged fit composes a candidate's.
    let blocked: number = 0;
    if (obstruction !== undefined) {
      const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        prepared.upper.worldRotation,
        posed.upper,
      );
      const mid: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        prepared.upper.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(turned, prepared.lowerOffset),
      );
      const end: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        mid,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.multiply(turned, prepared.lowerRotation),
            posed.lower,
          ),
          prepared.effectorOffset,
        ),
      );
      blocked = obstruction(mid, end);
    }
    return {
      pose: workspace.orient(workspace.pose(upper, lower), near),
      seed: { swivel, branch: index },
      shortfall: stop.shortfall,
      clamped: moved(unclamped.upper, upper) || moved(unclamped.lower, lower),
      blocked,
    };
  };
}

/*
 * Prepare `IHingedChainPlacer.free` of a prepared source.
 */
function prepareHingedChainFree(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  prepared: prepareHingedChainSource.ISource,
  posedAt: IHingedChainPosed,
  proximal: IProximalAngles,
): IFreeHingedChain {
  const upperCharts: IHingeCharts = prepareHingeCharts(
    source.chain.upper,
    prepared.upperBasis,
    source.restFrames?.[source.chain.upper],
  );
  const readEffector: IFreeEffectorReader | null = prepareFreeEffector(
    source,
    prepared,
  );
  return (
    at: prepareHingedChainSource.IPrepared,
    swivel: number,
    branch: number,
  ): AutoMovieEngineMotionKinematics.IHingedChainFreeFit => {
    const posed: AutoMovieEngineHingedArmSwivel.IPoseResult = posedAt(at).pose(
      at.branches[branchOf(at, branch)]!.theta,
    )(swivel);
    const { upper, lower }: IProximal = proximal(posed);
    const effector: IFreeEffector | null =
      readEffector === null ? null : readEffector(posed);
    return {
      upper,
      lower,
      effector: effector?.pose ?? null,
      charts: {
        upper: upperCharts(posed.upper),
        effector: effector?.charts ?? null,
      },
    };
  };
}

/*
 * Prepare the root's and the mid joint's clinical angles of a swivel's pose
 * before the range of motion applies, each decomposed on its prepared basis in
 * its own domain.
 */
function prepareProximalAngles(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  { prepared, upperBasis, lowerBasis }: prepareHingedChainSource.ISource,
): IProximalAngles {
  const { upper, lower } = source.chain;
  const decomposeUpper: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      upperBasis,
      source.restFrames?.[upper],
      prepared.upperDomain,
    );
  const decomposeLower: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      lowerBasis,
      source.restFrames?.[lower],
      prepared.lowerDomain,
    );
  return (posed: AutoMovieEngineHingedArmSwivel.IPoseResult): IProximal => ({
    upper: { bone: upper, ...decomposeUpper(posed.upper) },
    lower: { bone: lower, ...decomposeLower(posed.lower) },
  });
}

/*
 * Prepare the end joint's angles at the swivel before its range applies: the
 * requested effector rotation relative to the mid bone posed by the hinge alone
 * (no distal twist), decomposed on the end joint's clinical basis in its own
 * domain, as `prepareOrientChainEffector` reads the same rotation before it
 * splits the twist and projects; null without a requested rotation.
 */
function prepareFreeEffector(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  { prepared, workspace }: prepareHingedChainSource.ISource,
): IFreeEffectorReader | null {
  const rotation: IAutoMovieQuaternion | undefined = source.effectorRotation;
  if (rotation === undefined) return null;
  const effector: AutoMovieHumanoidBone = source.chain.effector;
  const basis: IAutoMovieJointAxes = workspace.rig.basis(
    effector,
    "decomposeJointRotation axes",
  );
  const frame: IAutoMovieRestFrame | undefined = source.restFrames?.[effector];
  const decompose: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      basis,
      frame,
      {
        bone: effector,
        constraint: AutoMovieEngineKinematics.getConstraint(
          effector,
          workspace.rig.bone(effector)?.constraint ?? null,
        ),
      },
    );
  const charts: IHingeCharts = prepareHingeCharts(effector, basis, frame);
  const restInverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    prepared.effectorBaseRotation,
  );
  return (
    posed: AutoMovieEngineHingedArmSwivel.IPoseResult,
  ): IFreeEffector => {
    const lower: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          prepared.upper.worldRotation,
          posed.upper,
        ),
        prepared.lowerRotation,
      ),
      posed.lower,
    );
    const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        restInverse,
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(lower),
          rotation,
        ),
      ),
    );
    return {
      pose: { bone: effector, ...decompose(local) },
      charts: charts(local),
    };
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
 * Prepare a joint rotation's two Euler readings, clinical degrees: the principal
 * chart and the other triple that composes to the same rotation
 * (`alternateRigJointAngles`), each lifted through the joint's rest frame as
 * the decomposition lifts its own (`prepareToClinicalAngle`). These are the two
 * families of solutions Tolani, Goswami and Badler 2000 (section 3.3) find for
 * the root's and the end joint's angles.
 */
function prepareHingeCharts(
  bone: IAutoMovieJointPose["bone"],
  basis: IAutoMovieJointAxes,
  frame: IAutoMovieRestFrame | undefined,
): IHingeCharts {
  const decompose: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(basis);

  // Right-handedness of the basis, as the decomposition reads it.
  const handed: 1 | -1 =
    AutoMovieEngineVector3.dot(
      basis.twist,
      AutoMovieEngineVector3.cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const placement: IAutoMovieJointAxes["twistPlacement"] =
    basis.rotationOrder === "flexion-abduction-twist"
      ? undefined
      : basis.twistPlacement;
  const flexion: (rig: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToClinicalAngle(frame?.flexion);
  const abduction: (rig: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToClinicalAngle(frame?.abduction);
  const twist: (rig: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToClinicalAngle(frame?.twist);
  function lifted(angles: IAutoMovieResolvedJointAngles): IAutoMovieJointPose {
    return {
      bone,
      flexion: flexion(angles.flexion),
      abduction: abduction(angles.abduction),
      twist: twist(angles.twist),
    };
  }
  return (
    q: IAutoMovieQuaternion,
  ): AutoMovieEngineMotionKinematics.IHingedChainJointCharts => {
    const rig: IAutoMovieResolvedJointAngles = decompose(q);
    const other: IAutoMovieResolvedJointAngles =
      AutoMovieEngineKinematics.alternateRigJointAngles(rig, placement, handed);
    return [lifted(rig), lifted(other)];
  };
}

/*
 * The end joint as its rotation error reads it
 * (`prepareFitHingedRotationError`): its clinical basis, rest frame, range and
 * the inverse of its fixed rest rotation.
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
 * Prepare the end joint as `prepareFitHingedRotationError` reads it, from the
 * rig.
 */
function prepareHingedEnd(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
): IHingedEnd {
  const effector: AutoMovieHumanoidBone = source.chain.effector;
  return {
    basis: rig.basis(effector, "decomposeJointRotation axes"),
    frame: source.restFrames?.[effector],
    constraint: AutoMovieEngineKinematics.getConstraint(
      effector,
      rig.bone(effector)?.constraint ?? null,
    ),
    restInverse: rig.effectorRestInverse(),
  };
}

/*
 * The poser of a bend branch: the chain's pose at a swivel, degrees.
 */
type IHingedPoser = (
  swivel: number,
) => AutoMovieEngineHingedArmSwivel.IPoseResult;

/*
 * A lower bound over an interval of swivels, degrees.
 */
type IHingedMiss = (low: number, high: number) => number;

/*
 * The search of one fixed set of options.
 */
type IHingedSearch = ReturnType<
  typeof AutoMovieEngineKinematics.prepareHingedArmArticulation
>;

/*
 * The swivel geometry of a chain toward a request.
 */
type IHingedChainPosed = (
  at: prepareHingedChainSource.IPrepared,
) => IAutoMovieHingedArmSwivel.IPreparedTarget;

/*
 * A source's placement at a request.
 */
type IPlaceHingedChain = (
  request: Pick<IAutoMovieFitChainToTargetProps, "near" | "obstruction">,
  at: prepareHingedChainSource.IPrepared,
  swivel: number,
  branch: number,
) => AutoMovieEngineMotionKinematics.IHingedChainPlacement;

/*
 * A source's free angles at a request.
 */
type IFreeHingedChain = (
  at: prepareHingedChainSource.IPrepared,
  swivel: number,
  branch: number,
) => AutoMovieEngineMotionKinematics.IHingedChainFreeFit;

/*
 * The end joint's free angles at a swivel's pose.
 */
type IFreeEffectorReader = (
  posed: AutoMovieEngineHingedArmSwivel.IPoseResult,
) => IFreeEffector;

/*
 * A joint rotation's two Euler readings.
 */
type IHingeCharts = (
  q: IAutoMovieQuaternion,
) => AutoMovieEngineMotionKinematics.IHingedChainJointCharts;

/*
 * The root's and the mid joint's angles at a swivel's pose.
 */
type IProximalAngles = (
  posed: AutoMovieEngineHingedArmSwivel.IPoseResult,
) => IProximal;

/*
 * The root's and the mid joint's clinical angles.
 */
interface IProximal {
  upper: IAutoMovieJointPose;
  lower: IAutoMovieJointPose;
}

/*
 * A continued fit's start: the swivel, null where an interval vanished, whether
 * the arc the seed was admitted in vanished, and whether it vanished because no
 * swivel at all takes the rotation (`IAutoMovieSwivelSeed`).
 */
interface IHingedStart {
  swivel: number | null;
  vanished: boolean;
  unreached: boolean;
}

/*
 * A start at a swivel, nothing vanished.
 */
function startAt(swivel: number): IHingedStart {
  return { swivel, vanished: false, unreached: false };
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

interface IFitHingedChainCandidateScoreResult {
  overshoot: number;
  deviation: number;
  exact?: () => number;
  tiebreak?: () => number;
}

