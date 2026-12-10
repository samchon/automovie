import type { IAutoMovieError } from "./IAutoMovieError";

/** The requested SDK operation realized the authored value. */
export interface IAutoMovieValidationPassed<T, E extends IAutoMovieError> {
  /** Successful realization discriminant. */
  readonly success: true;

  /** The authored value as realized by the operation. */
  readonly data: T;

  /** Non-blocking findings in the order documented by the operation. */
  readonly warnings?: readonly E[];
}
