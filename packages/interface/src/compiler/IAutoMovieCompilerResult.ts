import type { IAutoMovieCompilerFinding } from "../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";

/** Independent findings at the first refusing stage, in path and condition order. */
export type IAutoMovieCompilerResult<Value, Kind extends string = string> =
  IAutoMovieResult<Value, IAutoMovieCompilerFinding<Kind>, null>;
