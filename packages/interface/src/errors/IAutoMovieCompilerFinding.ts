import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { AutoMovieSolverTermination } from "./AutoMovieSolverTermination";
import type { IAutoMovieCompilerVerdict } from "./IAutoMovieCompilerVerdict";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";
import type { IAutoMovieErrorFeasible } from "./IAutoMovieErrorFeasible";
import type { IAutoMovieSolverWitness } from "./IAutoMovieSolverWitness";

/** A refusal or warning at the stage that owns the failed condition. */
export interface IAutoMovieCompilerFinding<
  Kind extends string = string,
> extends IAutoMovieErrorBase<"compiler", Kind> {
  /** Registered query or service that found the condition. */
  readonly producer: string;

  /** Authored path in traversal order. Numeric segments are array indices. */
  readonly segments: readonly (string | number)[];

  /** Current source chain, empty when the request has no authored source. */
  readonly sources: readonly IAutoMovieCompilerLocation[];

  /** Enclosing repeat ordinals, outermost first. Empty outside repeats. */
  readonly iterations: readonly number[];

  /** Computable correction. An absent range or list conveys no feasibility claim. */
  readonly feasible?: IAutoMovieErrorFeasible;

  /** Upstream findings, absent for a direct failure. */
  readonly causes?: readonly IAutoMovieCompilerFinding[];

  /** Earliest dropped action when it prevented this action from running. */
  readonly firstDroppedAction?: string;

  /** Solver stop, absent when no solver stopped. Only `infeasible` proves no solution exists. */
  readonly termination?: AutoMovieSolverTermination;

  /** Measured residual, constraint slack and solver counts at the stop. */
  readonly witness?: IAutoMovieSolverWitness;

  /** Evidence behind a geometric finding, absent for other conditions. */
  readonly verdict?: IAutoMovieCompilerVerdict;
}
