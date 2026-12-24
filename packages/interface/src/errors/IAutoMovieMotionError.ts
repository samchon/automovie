import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieSolverTermination } from "./AutoMovieSolverTermination";
import type { IAutoMovieArchetypeError } from "./IAutoMovieArchetypeError";
import type { IAutoMovieCompilerFinding } from "./IAutoMovieCompilerFinding";
import type { IAutoMovieConstraintError } from "./IAutoMovieConstraintError";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";
import type { IAutoMovieErrorFeasible } from "./IAutoMovieErrorFeasible";
import type { IAutoMovieGeometryError } from "./IAutoMovieGeometryError";
import type { IAutoMovieRouteError } from "./IAutoMovieRouteError";
import type { IAutoMovieScheduleCallbackError } from "./IAutoMovieScheduleCallbackError";
import type { IAutoMovieScheduleError } from "./IAutoMovieScheduleError";
import type { IAutoMovieSolverWitness } from "./IAutoMovieSolverWitness";
import type { IAutoMovieTrajectoryIntegrationError } from "./IAutoMovieTrajectoryIntegrationError";

/**
 * An unrealized performer or entity action, or a finding about its motion.
 *
 * @todo Waits for the engine to report a failed constraint with its frames,
 *   interval, value and bound. Then that finding replaces the human law here.
 */
export interface IAutoMovieMotionError extends IAutoMovieErrorBase<
  "motion",
  IAutoMovieMotionError.Kind
> {
  /** The performer or entity id. Empty for a law called without either. */
  readonly performer: string;

  /** Name of the affected action. */
  readonly act: string;

  /** One-based occurrence in the performer's chain. Zero for an unscheduled law. */
  readonly instance: number;

  /** First dropped action whose missing cue or entry state this refusal depends on. */
  readonly causedBy?: IAutoMovieMotionError.IDroppedAction;

  /** Action parameter or composition axis that produced the finding. */
  readonly axis: string;

  /** Feasible inputs, or null when the law has no feasible range or list. */
  readonly feasible: IAutoMovieErrorFeasible | null;

  /** Arm group that the law identifies, when applicable. */
  readonly group?: number;

  /** The upstream finding when a placed action inherits a refusal. */
  readonly source?:
    | IAutoMovieArchetypeError
    | IAutoMovieCompilerFinding
    | IAutoMovieConstraintError
    | IAutoMovieGeometryError
    | IAutoMovieMotionError
    | IAutoMovieRouteError
    | IAutoMovieScheduleCallbackError
    | IAutoMovieScheduleError
    | IAutoMovieTrajectoryIntegrationError;

  /** Solver termination that prevented a trajectory refinement. */
  readonly quadratic?: IAutoMovieMotionError.IQuadraticTermination;

  /** Typed solver stop class. Only `infeasible` proves no solution exists. */
  readonly termination?: AutoMovieSolverTermination;

  /** Measured residual, constraint slack and solver counts at the stop. */
  readonly witness?: IAutoMovieSolverWitness;

  /**
   * The nearest path a repair tried, where it came nearer than the refused
   * path that `value` and `reason` read. Neither path was admitted.
   */
  readonly nearest?: IAutoMovieMotionError.INearest;
}

/** Categories of a motion finding. */
export namespace IAutoMovieMotionError {
  /** The performer and occurrence to repair before retrying a dependent action. */
  export interface IDroppedAction {
    readonly performer: string;
    readonly act: string;
    readonly instance: number;
    readonly anchor?: string;
  }

  /** The numerical termination and its original diagnostic. */
  export interface IQuadraticTermination {
    /** Why no step was returned. */
    readonly status: IAutoMovieConstraintError.QuadraticStatus;

    /** Findings from the solver or its admitted bounds. */
    readonly errors: readonly IAutoMovieConstraintError[];
  }

  /** A refused trial's worst finding, read on its whole path. */
  export interface INearest {
    /** Action parameter or composition axis of the trial's worst finding. */
    readonly axis: string;

    /** Its excess past the admitted slack, in the unit of the refusal's value. */
    readonly value: number;

    /** What the trial still breaks. */
    readonly reason: string;

    /** Film second where the trial failed, when timed. */
    readonly filmSecond?: number;

    /** Named task or invariant that limited the trial. */
    readonly task?: string;

    /** Witness point in world metres, when positional. */
    readonly point?: IAutoMovieVector3;

    /** Full measured residual and constraint slack of the trial. */
    readonly witness?: IAutoMovieSolverWitness;
  }

  /**
   * The classes of refusal, each repaired at a different place:
   *
   * - `parameter`: a value outside what the action accepts; change the value.
   * - `service`: a required motion law is unavailable in this compiler.
   * - `reach`: a target, site or support the body cannot reach from where it is;
   *   move the target, come nearer, or let the body lean or step.
   * - `affordance`: a prop, a point or a grip that is missing or already held;
   *   name one that exists or release the hand.
   * - `channel`: two movements claim one body part at one time; give one of them
   *   another part or another time.
   * - `cut`: an action is cut where its law declares no window; cut inside a
   *   declared window.
   * - `participant`: a performer, a partner's action or an anchor the action
   *   reads is absent; add it or place it earlier.
   * - `base`: the state the action is entered from does not allow it (the feet,
   *   the seat, the heading); change what precedes it.
   * - `rule`: the placed performance breaks a production rule it was given.
   */
  export type Kind =
    | "parameter"
    | "service"
    | "reach"
    | "affordance"
    | "channel"
    | "cut"
    | "participant"
    | "base"
    | "rule";
}
