import type { IAutoMovieError } from "../validation/IAutoMovieError";

/** A realized SDK value or its collected errors and optional declared fallback. */
export type IAutoMovieResult<
  T,
  ErrorT extends IAutoMovieError = IAutoMovieError,
  Fallback = never,
> = IAutoMovieResult.ISuccess<T, ErrorT> | IAutoMovieResult.IFailure<ErrorT, Fallback>;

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

  /** A refusal carries a value only when the operation declares a fallback. */
  export type IFailure<
    ErrorT extends IAutoMovieError = IAutoMovieError,
    Fallback = never,
  > = [Fallback] extends [never]
    ? IRefused<ErrorT>
    : IRefused<ErrorT> & { readonly value: Fallback };

  /** Findings common to refusals with and without a fallback. */
  interface IRefused<ErrorT extends IAutoMovieError> {
    /** Failed realization discriminant. */
    readonly success: false;

    /** Error-severity findings in the order documented by the operation. */
    readonly errors: readonly ErrorT[];

    /** Non-blocking findings collected alongside those errors. */
    readonly warnings?: readonly ErrorT[];
  }
}
