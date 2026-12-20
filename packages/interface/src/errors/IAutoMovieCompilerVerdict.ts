import type { IAutoMovieCompilerProof } from "./IAutoMovieCompilerProof";
import type { IAutoMovieCompilerUndecided } from "./IAutoMovieCompilerUndecided";
import type { IAutoMovieCompilerViolation } from "./IAutoMovieCompilerViolation";

/** Strength and scope of a geometric check. */
export type IAutoMovieCompilerVerdict =
  | IAutoMovieCompilerProof
  | IAutoMovieCompilerViolation
  | IAutoMovieCompilerUndecided;
