import type { IAutoMovieError } from "./IAutoMovieError";

/**
 * An SDK operation's value and findings.
 *
 * Use `null` when failure produces no usable value.
 */
export type IAutoMovieResult<
  T,
  ErrorT extends IAutoMovieError = IAutoMovieError,
  FallbackT = T,
> =
  | IAutoMovieResult.ISuccess<T, ErrorT>
  | IAutoMovieResult.IFailure<FallbackT, ErrorT>;

/** Branch shapes of a public SDK operation result. */
export namespace IAutoMovieResult {
  /** Successful realization of the requested operation. */
  export interface ISuccess<T, ErrorT extends IAutoMovieError = IAutoMovieError> {
    /** Successful realization discriminant. */
    readonly success: true;

    /** The realized value. */
    readonly value: T;

    /** Non-blocking findings in the order documented by the operation. */
    readonly warnings?: readonly ErrorT[];
  }

  /** The operation's reported value and its collected errors. */
  export interface IFailure<T, ErrorT extends IAutoMovieError = IAutoMovieError> {
    /** Failed realization discriminant. */
    readonly success: false;

    /** The operation-specific value, such as a partial route or null. */
    readonly value: T;

    /** Error-severity findings in the order documented by the operation. */
    readonly errors: readonly ErrorT[];

    /** Non-blocking findings collected alongside those errors. */
    readonly warnings?: readonly ErrorT[];
  }
}
