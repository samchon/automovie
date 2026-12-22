import type { AutoMovieSolverTermination, IAutoMovieSolverWitness } from "@automovie/interface";

/** Why no change of the body keeps every limit, and which limits oppose each other. */
export interface IBodyRefusal {
  readonly termination: AutoMovieSolverTermination;
  readonly witness: IAutoMovieSolverWitness;
}
