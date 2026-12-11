import type { IAutoMovieConstraintError } from "./IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../core/IAutoMovieResult";

/** Findings from the engine constraint checks that ran for an artifact. */
export type IAutoMovieConstraintValidation = IAutoMovieResult<
  undefined,
  IAutoMovieConstraintError
>;
