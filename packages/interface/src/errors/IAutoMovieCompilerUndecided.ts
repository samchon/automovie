import type { AutoMovieSolverTermination } from "./AutoMovieSolverTermination";
import type { IAutoMovieSolverWitness } from "./IAutoMovieSolverWitness";

/** Neither a proof nor a witnessed violation was available. */
export interface IAutoMovieCompilerUndecided {
  readonly type: "undecided";

  /** Geometry for which the test lacked evidence. */
  readonly representation: "proxy" | "display" | "decoded";

  /** Missing bound, evidence or other stopping condition. */
  readonly reason: string;

  /** Typed stop class that left the condition undecided. */
  readonly termination?: Exclude<AutoMovieSolverTermination, "infeasible">;

  /** Measured residual, interval or bound at the stop. */
  readonly witness?: IAutoMovieSolverWitness;
}
