import type { AutoMovieViolationKind } from "../validation/AutoMovieViolationKind";
import type { AutoMovieSolverTermination } from "./AutoMovieSolverTermination";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";
import type { IAutoMovieErrorFeasible } from "./IAutoMovieErrorFeasible";
import type { IAutoMovieSolverWitness } from "./IAutoMovieSolverWitness";

/** An authored value that breaches an engine constraint. */
export interface IAutoMovieConstraintError extends IAutoMovieErrorBase<
  "constraint",
  AutoMovieViolationKind
> {
  /** Signed distance beyond the bound in the constrained quantity's units. */
  readonly overshoot?: number;

  /** Refinement-graph node where the authored constraint was checked. */
  readonly node?: string;

  /** The named condition reported by the numerical operation. */
  readonly cause?: string;

  /** The input or measured axis identified by the operation. */
  readonly axis?: string;

  /** The feasible inputs when the operation measured them. */
  readonly feasible?: IAutoMovieErrorFeasible | null;

  /** Why a quadratic program produced no minimizer. */
  readonly quadraticStatus?: IAutoMovieConstraintError.QuadraticStatus;

  /** Typed solver stop class. Only `infeasible` proves no solution exists. */
  readonly termination?: AutoMovieSolverTermination;

  /** Measured residual, constraint slack and solver counts at the stop. */
  readonly solverWitness?: IAutoMovieSolverWitness;
}

/** The numerical outcome of a quadratic solver that returned no step. */
export namespace IAutoMovieConstraintError {
  /** The bounds, objective or convergence prevented a solution. */
  export type QuadraticStatus =
    | "infeasible"
    | "unbounded"
    | "stalled"
    | "exhausted"
    | "singular";

  /** A quadratic program termination. */
  export interface IQuadratic extends IAutoMovieConstraintError {
    readonly quadraticStatus: QuadraticStatus;

    /** The numerical solver's own code when it attempted the program. */
    readonly solverStatus?: number;
  }
}
