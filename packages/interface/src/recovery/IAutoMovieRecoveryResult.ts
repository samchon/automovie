import type { IAutoMovieResult } from "../core/IAutoMovieResult";
import type { IAutoMovieRecoveryError } from "../validation/IAutoMovieRecoveryError";
import type { AutoMovieRecoveryOperator } from "./AutoMovieRecoveryOperator";

/** Completed recovery or an explicit null value with termination findings. */
export type IAutoMovieRecoveryResult<T> =
  | IAutoMovieRecoveryResult.ICompleted<T>
  | IAutoMovieRecoveryResult.ITerminated;

/** Operation identity and coverage on the shared result branches. */
export namespace IAutoMovieRecoveryResult {
  /** Usable recovery output, including output with partial coverage. */
  export interface ICompleted<T> extends IAutoMovieResult.ISuccess<T, IAutoMovieRecoveryError> {
    /** Operation that produced the output. */
    operator: AutoMovieRecoveryOperator;

    /** Whether the operation covered the requested domain. */
    type: "complete" | "partial";
  }

  /** An operation that stopped before it produced usable output. */
  export interface ITerminated extends IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError> {
    /** Operation that stopped. */
    operator: AutoMovieRecoveryOperator;

    /** Whether the input was refused, the operation failed, or the caller cancelled it. */
    type: "refused" | "failed" | "cancelled";
  }
}
