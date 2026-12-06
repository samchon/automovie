import { createPhysicalIcpController } from "../internal/icp-controller/createPhysicalIcpController";
import { initializePhysicalIcpController } from "../internal/icp-controller/initializePhysicalIcpController";
import { PHYSICAL_ICP_CONTROLLER_ZULU } from "../internal/icp-controller/PHYSICAL_ICP_CONTROLLER_ZULU";
import { preparePhysicalIcpControllerUpdate } from "../internal/icp-controller/preparePhysicalIcpControllerUpdate";
import type { AutoMovieEnginePhysicalAngularMomentumIntegrator } from "./AutoMovieEnginePhysicalAngularMomentumIntegrator";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";

/**
 * The controller's state, parameters and result.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPController.java
 */
export namespace AutoMovieEnginePhysicalIcpController {
  /**
   * Prepare one update of IHMC's capture-point feedback controller.
   *
   * One small program over `dCoP` and `dCMP` (`physicalIcpControllerQp`)
   * returns the capture point to its plan, with Zulu's parameters by default.
   *
   * - Feed-forward: the perfect pivot `ξ_d - ξ_d' / ω`; Zulu's null alpha
   *   calculators make it the feed-forward itself (l.295-308, l.372-375).
   * - Error: `ξ - ξ_d`, dead-banded along itself (l.315-351); within the band
   *   it is zero, and a zero error fails the program, keeping the last
   *   solution, as in the reference.
   * - Gains: `K = 1 + K_p` along and across the plan's motion, across both
   *   ways at rest (`ICPControllerHelper` l.30-57); the CoP weight is over
   *   the gains' magnitude (l.506-519).
   * - Limits: the feedback bounds apply unless just initialized or after five
   *   failures (l.385-408); Zulu leaves them and the pivot unbounded.
   * - Output: the centre of pressure, feed-forward plus `dCoP`, and the
   *   pivot, that plus `dCMP` and the smart integral (l.490-504).
   *
   * Points share one horizontal frame, metres; the controller is invariant
   * under its rotations and reflections.
   *
   * @param prepared The control period, seconds, and the parameters.
   * @returns The update from the state, support vertices, planned and actual
   *   capture points, centre of mass and `ω` to the next state.
   * @returns The update: from the controller's state, the support polygon's
   *   vertices, in any order, the planned capture point and its rate, the
   *   capture point and the centre of mass, and the pendulum's rate omega, per
   *   second, the state after the update, which holds the program's feedback
   *   pair, the commanded centre of pressure and pivot, and whether the program
   *   was solved.
   */
  export function prepareUpdate(
    prepared: IPrepareInput,
  ): (input: IInput) => IResult {
    return preparePhysicalIcpControllerUpdate(prepared);
  }

  /** What every update shares. */
  export interface IPrepareInput {
    /** The control period, seconds. */
    dt: number;

    /** Overrides of {@link ZULU}'s parameters; absent, Zulu's apply. */
    parameters?: Partial<IParameters>;
  }

  /** One update's state, support, plan and measured capture point. */
  export interface IInput {
    /** The controller's state from the previous update. */
    state: Readonly<IState>;

    /** The support polygon's vertices, metres, in any order. */
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];

    /** The planned capture point, metres. */
    desired: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The planned capture point's rate, metres per second. */
    desiredVelocity: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The measured capture point, metres. */
    capture: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The centre of mass, metres. */
    center: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The pendulum's natural rate, per second. */
    omega: number;
  }

  /** What the controller keeps between updates. */
  export interface IState {
    /**
     * The last solved centre-of-pressure feedback, metres.
     *
     * Both `feedbackCoPDelta` and the solver's previous solution, which change
     * together (l.451-457, `ICPControllerQPSolver` l.582-591).
     */
    copDelta: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The last solved pivot offset from the centre of pressure, metres. */
    cmpDelta: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The smart integrator's state. */
    integrator: AutoMovieEnginePhysicalAngularMomentumIntegrator.IState;

    /** Whether the controller was just initialized, ignoring the rate limit. */
    ignoreRateLimit: boolean;

    /** How many updates the program has failed, never reset. */
    failures: number;
  }

  /** The controller's parameters. */
  export interface IParameters {
    /** The CoP feedback's weight along the plan's motion. */
    forwardWeight: number;

    /** Its weight across the motion. */
    lateralWeight: number;

    /** The total feedback's rate weight, before division by dt^2. */
    rateWeight: number;

    /** The CoP and CMP feedbacks' own rate weight, before division by dt^2. */
    copCmpRateWeight: number;

    /** K_p along the plan's motion. */
    kpParallel: number;

    /** K_p across it, and both ways while the plan is at rest. */
    kpOrthogonal: number;

    /** The integrator's gain K_i, per second. */
    ki: number;

    /** The dynamics task's weight. */
    dynamicsWeight: number;

    /** The pivot offset's weight, the angular-momentum minimization weight. */
    cmpWeight: number;

    /** Whether the CoP weights are divided by the gains' magnitude. */
    scaleWeightWithGain: boolean;

    /** The feedback direction task's weight; zero drops it. */
    directionWeight: number;

    /** How far inside the support the centre of pressure stays, metres. */
    safeCopDistance: number;

    /** The capture point error's dead band, metres. */
    deadband: number;

    /** Whether the smart integrator runs. */
    smartIntegrator: boolean;

    /** The speed under which the body is stuck, metres per second. */
    stuckThreshold: number;

    /** The total feedback's bound along the plan's motion, metres. */
    maxFeedbackParallel: number;

    /** Its bound across the motion, and both ways at rest, metres. */
    maxFeedbackOrthogonal: number;

    /** The total feedback's rate bound, metres per second. */
    maxFeedbackRate: number;

    /** The integral's leak ratio per second. */
    integralLeak: number;

    /** The integral's largest length, metres. */
    maxIntegral: number;
  }

  /**
   * Zulu's parameters (`ZuluICPControllerParameters`).
   *
   * Weights 0.5 forward and lateral (l.12-24), rate weight 1e-8 (l.26-31),
   * `K_p` 2.5 along and 2.0 across with `K_i` 2.0 (l.33-41), dynamics 1e4
   * (l.43-47), angular momentum 10 (l.49-54), gain-scaled weights (l.56-60),
   * a 0.06 m/s smart integrator (l.86-96) and direction 1e6 (l.98-102). The
   * rest are `ICPControllerParameters` defaults: no CoP-CMP rate weight, no
   * dead band, a 2 mm safe distance and CMP feedback on, so four variables.
   * The bounds are `ICPControlGains`' unbounded ones (l.10-13), the leak and
   * length `IntegratorGains`' (l.7-9).
   */
  export const ZULU: Readonly<IParameters> = PHYSICAL_ICP_CONTROLLER_ZULU;

  /** The controller's result. */
  export interface IResult {
    /** The state after the update; its feedback pair is this update's. */
    state: IState;

    /** The commanded centre of pressure, metres. */
    cop: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The commanded centroidal moment pivot, metres. */
    cmp: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** Whether the program was solved; otherwise the last solution was kept. */
    converged: boolean;
  }

  /**
   * Create a new controller state as constructed (l.111-138).
   *
   * No solution or failure yet, the rate limit kept and the integrator new.
   *
   * @returns The state.
   */
  export function create(): IState {
    return createPhysicalIcpController();
  }

  /**
   * Initialize a controller on a walking state's change (l.232-236).
   *
   * The next update ignores the feedback limits and the integrator resets;
   * the last solution and failure count stay.
   *
   * @param state The state to initialize.
   * @returns The state.
   */
  export function initialize(state: Readonly<IState>): IState {
    return initializePhysicalIcpController(state);
  }
}
