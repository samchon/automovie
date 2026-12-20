import type { IAutoMovieCompilerFinding } from "../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieErrorBase } from "../errors/IAutoMovieErrorBase";

/**
 * Report a native refusal at its current use.
 *
 * Resolve sources and nested solver findings from their own relative paths
 * on every read, including a reused physical result.
 */
export type IAutoMovieCompilerLocated<Error> = Error extends IAutoMovieErrorBase
  ? Pick<IAutoMovieCompilerFinding, "sources" | "segments" | "iterations"> & {
      readonly [Key in keyof Error]: Key extends "source" | "cause"
        ? IAutoMovieCompilerLocated<Error[Key]>
        : Key extends "quadratic"
          ? IAutoMovieCompilerLocated.ISolver<Error[Key]>
          : Error[Key];
    }
  : Error;

export namespace IAutoMovieCompilerLocated {
  /** Preserve solver status and decorate each independent finding. */
  export type ISolver<Value> = Value extends Readonly<Record<"errors", readonly IAutoMovieErrorBase[]>>
    ? Omit<Value, "errors"> & Readonly<Record<"errors", readonly IAutoMovieCompilerLocated<Value["errors"][number]>[]>>
    : Value;
}
