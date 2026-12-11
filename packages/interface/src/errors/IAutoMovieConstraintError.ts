import type { AutoMovieViolationKind } from "../validation/AutoMovieViolationKind";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** An authored value that breaches an engine constraint. */
export interface IAutoMovieConstraintError
  extends IAutoMovieErrorBase<"constraint", AutoMovieViolationKind> {
  /** Signed distance beyond the bound in the constrained quantity's units. */
  readonly overshoot?: number;

  /** Refinement-graph node where the authored constraint was checked. */
  readonly node?: string;

  /** Why a quadratic program produced no minimizer. */
  readonly quadraticStatus?: IAutoMovieConstraintError.QuadraticStatus;
}

/** The numerical outcome of a quadratic solver that returned no step. */
export namespace IAutoMovieConstraintError {
  /** The bounds, objective or convergence prevented a solution. */
  export type QuadraticStatus = "infeasible" | "unbounded" | "stalled";

  /** A quadratic program termination. */
  export interface IQuadratic extends IAutoMovieConstraintError {
    readonly quadraticStatus: QuadraticStatus;

    /** The numerical solver's own code when it attempted the program. */
    readonly solverStatus?: number;
  }
}
