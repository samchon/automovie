import type { IAutoMovieCompilerFinding } from "../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieErrorBase } from "../errors/IAutoMovieErrorBase";

/**
 * A native refusal reported at its current use. Resolve every upstream
 * source from its own relative path, even on reuse of the physical result.
 */
export type IAutoMovieCompilerLocated<Error> = Error extends IAutoMovieErrorBase
  ? Pick<IAutoMovieCompilerFinding, "sources" | "segments" | "iterations"> & {
      readonly [Key in keyof Error]: Key extends "source"
        ? IAutoMovieCompilerLocated<Error[Key]>
        : Error[Key];
    }
  : Error;
