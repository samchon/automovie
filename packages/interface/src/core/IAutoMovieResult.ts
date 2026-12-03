import type { IAutoMovieResultFailure } from "./IAutoMovieResultFailure";
import type { IAutoMovieResultSuccess } from "./IAutoMovieResultSuccess";

/**
 * The outcome of an operation that either produces a value or refuses with a
 * reason. Dispatch on `success`; the reason text names the refused premise.
 */
export type IAutoMovieResult<T> =
  | IAutoMovieResultSuccess<T>
  | IAutoMovieResultFailure;
