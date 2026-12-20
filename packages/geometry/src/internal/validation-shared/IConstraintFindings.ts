import type { IAutoMovieConstraintError } from "@automovie/interface";

export interface IConstraintFindings {
  errors: readonly IAutoMovieConstraintError[];
  warnings?: readonly IAutoMovieConstraintError[];
}
