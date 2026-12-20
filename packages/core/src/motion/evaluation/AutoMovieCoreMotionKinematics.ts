import type {
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePrepareChainFit,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWorkspace as IPrepareChainFitWorkspace } from "../../internal/motion-chain/prepare-chain-fit/IWorkspace";
import { kinematicsPrepareFitChainToTarget } from "../../internal/motion-kinematics/kinematicsPrepareFitChainToTarget";

/** Public articulated-chain fitting operations for Auto Movie Engine Motion. */
export namespace AutoMovieCoreMotionKinematics {
  /**
   * Reads the admitted lower prefix and final projected orientation immediately.
   */
  export type IChainEffectorReading = (
    rotation: IAutoMovieQuaternion,
    position: () => IAutoMovieVector3,
  ) => void;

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
    readonly chain: IPrepareChainFitWorkspace;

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

  /** Authored frame reader admitted by a seeded fit workspace. */
  export type ISeededChainReadAuthored = () => IAutoMovieResolvedBones;

  /** Branch-invariant lower-joint readings shared across one swivel branch. */
  export interface IHingedRotationBranch {
    /** Decomposed lower joint pose for this branch's fixed lower rotation. */
    readonly joint: IAutoMovieJointPose;
    /** Composed lower rotation at `joint`, computed lazily once per branch. */
    readonly readArticulated: () => IAutoMovieQuaternion;
    /** Composed untwisted lower rotation, computed lazily once per branch. */
    readonly readUntwisted: () => IAutoMovieQuaternion;
  }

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
    branchLower?: IHingedRotationBranch,
  ) => number;

  /** One target of a hinged fit and the seeds its search may start from. */
  export type IHingedChainGoal = Pick<
    IAutoMovieFitChainToTargetProps,
    "target" | "near" | "incumbent"
  >;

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
    return kinematicsPrepareFitChainToTarget(source);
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
   * A source prepared for placements at any target.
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

    /**
     * The swivels of each bend branch that the joint ranges admit at a target,
     * by a request sharing the source's fields, without searching or placing
     * the chain: Tolani, Goswami and Badler 2000, sections 3.2.3 and 3.2.4.
     *
     * The pole is the request's `bend`, or the side the source pose already
     * bends toward. Place a listed swivel and measure the pose before accepting
     * it: a range whose arcs have no closed form refuses nothing here. Empty
     * where the chain is not a hinged two-bone chain or is degenerate.
     */
    admitted(
      props: Pick<IAutoMovieFitChainToTargetProps, "target" | "bend">,
    ): IHingedChainAdmission[];
  }

  /**
   * One bend branch's admissible swivels at a target.
   */
  export interface IHingedChainAdmission {
    /** The bend branch, as `IHingedChainPlacer.place` takes it. */
    branch: number;

    /** How far the target lies beyond the branch's legal shell, metres. */
    shortfall: number;

    /** The swivel turning the middle joint toward the pole, degrees. */
    pole: number;

    /**
     * Admissible swivels with the arcs that hold them, degrees within half a
     * turn of `pole`, nearest first: the nearest one, or for an end joint with
     * one immobile axis the at most two that leave this axis neutral.
     */
    seeds: readonly IAutoMovieSwivelSeed[];

    /** The joint that leaves no swivel; null when `seeds` has one. */
    refused: "upper" | "lower" | "effector" | null;
  }
}
