import type { AutoMovieSolverTermination } from "@automovie/interface";

/**
 * A numeric operation stopped because its data or its work limit gave no result.
 *
 * The arguments met the contract, so the caller can try other data or refuse. A
 * broken contract throws a plain `Error`.
 */
export class SolverRefusal extends Error {
  public override readonly name: string = "SolverRefusal";

  /** Why the operation stopped. */
  public readonly termination: Exclude<AutoMovieSolverTermination, "infeasible">;

  public constructor(
    termination: Exclude<AutoMovieSolverTermination, "infeasible">,
    message: string,
  ) {
    super(message);
    this.termination = termination;
  }
}
