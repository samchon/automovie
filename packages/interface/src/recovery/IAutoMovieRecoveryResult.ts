import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieRecoveryError } from "../errors/IAutoMovieRecoveryError";
import type { AutoMovieRecoveryOperator } from "./AutoMovieRecoveryOperator";

/** A recovery operation's output, with null when no usable output was produced. */
export type IAutoMovieRecoveryResult<T> = IAutoMovieResult<
  T | null,
  IAutoMovieRecoveryError
> & IAutoMovieRecoveryResult.IStatus;

/** Recovery status carried with the result. */
export namespace IAutoMovieRecoveryResult {
  /** Operation identity and coverage reported with the result. */
  export interface IStatus {
    /** Operation that produced the result. */
    readonly operator: AutoMovieRecoveryOperator;

    /** Reported coverage or the way the operation terminated. */
    readonly type: Coverage | Termination;
  }

  /** Whether the usable output covers the requested domain. */
  export type Coverage = "complete" | "partial";

  /** Why an operation stopped before it produced usable output. */
  export type Termination = "refused" | "failed" | "cancelled";
}
