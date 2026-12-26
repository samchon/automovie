import type { IAutoMovieError } from "./IAutoMovieError";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * An SDK operation's value and findings.
 *
 * Use `null` when failure produces no usable value.
 *
 * @template Error Findings of the operation. A package may state findings of its own that
 *   {@link IAutoMovieError} does not list.
 */
export type IAutoMovieResult<
  T,
  Error extends IAutoMovieErrorBase = IAutoMovieError,
  Fallback = T,
> =
  | IAutoMovieResult.ISuccess<T, Error>
  | IAutoMovieResult.IFailure<Fallback, Error>;

/** Branch shapes of a public SDK operation result. */
export namespace IAutoMovieResult {
  /** Successful realization of the requested operation. */
  export interface ISuccess<
    T,
    Error extends IAutoMovieErrorBase = IAutoMovieError,
  > {
    /** Successful realization discriminant. */
    readonly success: true;

    /** The realized value. */
    readonly value: T;

    /** Non-blocking findings in the order documented by the operation. */
    readonly warnings?: readonly Error[];
  }

  /** The operation's reported value and its collected errors. */
  export interface IFailure<
    T,
    Error extends IAutoMovieErrorBase = IAutoMovieError,
  > {
    /** Failed realization discriminant. */
    readonly success: false;

    /** The operation-specific value, such as a partial route or null. */
    readonly value: T;

    /** Error-severity findings in the order documented by the operation. */
    readonly errors: readonly Error[];

    /** Non-blocking findings collected alongside those errors. */
    readonly warnings?: readonly Error[];
  }
}
