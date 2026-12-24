import type {
  IAutoMovieConstraintError,
  IAutoMovieMark,
  IAutoMovieMeasurePhysicalJointLimits,
  IAutoMoviePhysicalBalance,
  IAutoMoviePhysicalControllerCheckpoint,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalPlayback,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePlacedContact,
  IAutoMoviePlacedContinuity,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSceneCollision,
  IAutoMovieSweptCapsuleCollision,
} from "..";
import type { IAutoMovieCompilerMotion } from "./IAutoMovieCompilerMotion";
import type { IAutoMovieCompilerReader } from "./IAutoMovieCompilerReader";

/**
 * Physical evidence from already placed geometry, independent of a film edit.
 *
 * @todo Waits for the engine to report its active constraints, their forces and
 *   remaining errors. Then that report replaces this inspection.
 */
export interface IAutoMovieCompilerInspection {
  /** Inspect the same completed solve used for archive publication. */
  simulation(
    input: IAutoMoviePhysicalSimulationInput.IInput,
  ): IAutoMovieResult<
    IAutoMovieCompilerInspection.ISimulation,
    IAutoMovieCompilerMotion.IFinding,
    IAutoMoviePhysicalSimulation.IPrefix | null
  >;

  /** Predict recovery from observed support patches independently of the solver. */
  balance(
    input: IAutoMoviePhysicalBalance.IAssessInput,
  ): IAutoMovieResult<IAutoMoviePhysicalBalance.IResult, IAutoMovieConstraintError, null>;

  /** Return all three measured coordinates and raw limit violations in radians. */
  jointLimits(
    joint: IAutoMoviePhysicalJoint,
    parent: IAutoMovieRigidTransform,
    child: IAutoMovieRigidTransform,
  ): IAutoMovieResult<IAutoMovieMeasurePhysicalJointLimits.IResult, IAutoMovieConstraintError, null>;

  /** Measure a declared grip or support against the observed frame. */
  contact(
    request: IAutoMoviePlacedContact.IProps,
  ): IAutoMoviePlacedContact.IResult;

  /** Compare successive transforms, steps or custody observations. */
  continuity(
    request: IAutoMoviePlacedContinuity.IProps,
  ): IAutoMoviePlacedContinuity.IResult;

  /** Examine the full interval of a pair of capsules with affine endpoint motion. */
  sweep(
    request: IAutoMovieSweptCapsuleCollision.IProps,
  ): IAutoMovieSweptCapsuleCollision.IResult;

  /** Compare one placed layer within its budget and report every unresolved pair. */
  scene(
    request: Omit<IAutoMovieSceneCollision.IProps, "geometry">,
    exclusions?: ReadonlyMap<string, ReadonlySet<string>>,
  ): IAutoMovieSceneCollision.IResult;

  /**
   * Tightest whole-part depth per unordered pair at a layer-local second.
   *
   * Index by the lexicographically earlier id first. Joint-scoped permissions
   * require a matching surface witness and never authorize the entire part.
   */
  allowances(
    allowances: readonly IAutoMovieSceneCollision.IAllowance[],
    seconds: number,
  ): ReadonlyMap<string, ReadonlyMap<string, number>>;

  /** Reclassify a retained observation when only its permission changes. */
  classify(
    basis: IAutoMovieSceneCollision.IFinding["basis"],
    depth: number,
    margin: number,
    allowance: number | null,
  ): IAutoMovieSceneCollision.IFinding["status"];

  /** Prepare joint and bone marks once, then read the displayed physical frame. */
  skeleton(
    bodies: readonly Pick<IAutoMoviePhysicalSimulationInput.IBody, "id" | "profile">[],
  ): IAutoMovieResult<
    IAutoMovieCompilerReader<
      IAutoMoviePhysicalFrame,
      IAutoMovieResult<readonly IAutoMovieMark[], IAutoMovieConstraintError, null>
    >,
    IAutoMovieConstraintError,
    null
  >;
}

export namespace IAutoMovieCompilerInspection {
  /** Detached observations of a completed solve. No restart data is exposed. */
  export interface ISimulation {
    /** Admitted source with the effective integration settings. */
    readonly input: IAutoMoviePhysicalSimulationInput.IInput;
    readonly playback: IAutoMoviePhysicalPlayback;
    /**
     * Output intervals integrated by the producing solve, excluding reused
     * intervals and intervals with no active dynamics.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly recomputedSteps: number;
    /** Pre-solve tracking observations in simulation time order. */
    readonly tracking: readonly IAutoMoviePhysicalSimulationInput.IDiagnostic[];
    /** Initial state followed by every completed output interval. */
    readonly steps: readonly IAutoMovieCompilerInspection.IStep[];
  }

  /** Observations at a single output frame, including its support decisions. */
  export interface IStep {
    readonly frame: IAutoMoviePhysicalFrame;
    /** Current recovery state by assessed body id. */
    readonly recovery: Readonly<Record<string, IAutoMoviePhysicalRecoveryState>>;
    /** Bodies released from tracking. */
    readonly released: readonly string[];
    /** Tracking keys and their release-end seconds. */
    readonly softened: readonly (readonly [string, number])[];
    /** Fitted recovery plans by body id, independent of observed motion. */
    readonly balanceTargets: Readonly<Record<string, IAutoMoviePhysicalControllerCheckpoint.IBalanceTarget>>;
  }
}
