import type { IAutoMovieErrorFeasible } from "@automovie/interface";

/**
 * One thing that an environment is drawn without, or drawn otherwise than declared.
 *
 * Reported, it stands beside what is drawn. Thrown, it leaves out the one statement
 * whose reading it ended.
 */
export class EnvironmentFault extends RangeError {
  public constructor(
    /** Where the author can change it, or nothing where only the reader knows that. */
    public readonly segments: readonly (string | number)[],
    message: string,
    public readonly feasible?: IAutoMovieErrorFeasible,
    public readonly fix?: string,
    public readonly measured?: number,
    /** What was left out first, where this only hangs on that. */
    public readonly origin?: EnvironmentFault,
    /** Whether its finding is in the answer already. */
    public readonly told: boolean = false,
  ) {
    super(message);
  }
}
