import type { IAutoMovieErrorFeasible } from "@automovie/interface";

export class EnvironmentFault extends RangeError {
  public constructor(
    public readonly segments: readonly (string | number)[],
    message: string,
    public readonly feasible?: IAutoMovieErrorFeasible,
    public readonly fix?: string,
    public readonly measured?: number,
  ) {
    super(message);
  }
}
