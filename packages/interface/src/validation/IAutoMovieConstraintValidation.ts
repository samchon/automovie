import type { IAutoMovieConstraintError } from "./IAutoMovieConstraintError";
import type { IAutoMovieValidation } from "./IAutoMovieValidation";

/** Findings from the engine constraint checks that ran for an artifact. */
export type IAutoMovieConstraintValidation = IAutoMovieValidation<
  undefined,
  IAutoMovieConstraintError
>;
