import type { IAutoMovieErrorFeasible } from "@automovie/interface";

export class EnvironmentFault extends RangeError {
  public constructor(
    public readonly segments: readonly (string | number)[],
    message: string,
    public readonly feasible?: IAutoMovieErrorFeasible,
  ) {
    super(message);
  }
}
