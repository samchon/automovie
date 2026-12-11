import type { IAutoMovieResult } from "../core/IAutoMovieResult";
import type { IAutoMovieRecoveryError } from "../validation/IAutoMovieRecoveryError";
import type { AutoMovieRecoveryOperator } from "./AutoMovieRecoveryOperator";

/** A recovery operation's output, with null when no usable output was produced. */
export type IAutoMovieRecoveryResult<T> = IAutoMovieResult<
  T | null,
  IAutoMovieRecoveryError
> & {
  /** Operation that produced the result. */
  readonly operator: AutoMovieRecoveryOperator;

  /** Reported domain coverage or the way the operation terminated. */
  readonly type: IAutoMovieRecoveryResult.Coverage | IAutoMovieRecoveryResult.Termination;
};

/** Recovery status carried with the result. */
export namespace IAutoMovieRecoveryResult {
  /** Whether the usable output covers the requested domain. */
  export type Coverage = "complete" | "partial";

  /** Why an operation stopped before it produced usable output. */
  export type Termination = "refused" | "failed" | "cancelled";
}
