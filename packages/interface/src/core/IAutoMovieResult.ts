/**
 * The outcome of an operation that either produces a value or refuses with a
 * reason. Dispatch on `success`; the reason text names the refused premise.
 */
export type IAutoMovieResult<T> =
  | IAutoMovieResult.ISuccess<T>
  | IAutoMovieResult.IFailure;

/** The two outcomes of {@link IAutoMovieResult}. */
export namespace IAutoMovieResult {
  /** A produced value. */
  export interface ISuccess<T> {
    /** Discriminator of a produced value. */
    success: true;

    /** The value the operation produced. */
    value: T;
  }

  /** A refusal with the premise it broke. */
  export interface IFailure {
    /** Discriminator of a refusal. */
    success: false;

    /** The refused premise, with its relevant input values. */
    reason: string;
  }
}
