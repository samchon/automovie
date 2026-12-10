import type { IAutoMovieError } from "./IAutoMovieError";

/** The requested realization failed and supplies no substitute value. */
export interface IAutoMovieValidationFailed<E extends IAutoMovieError> {
  /** Failed realization discriminant. */
  readonly success: false;

  /** Error-severity findings in the order documented by the operation. */
  readonly errors: readonly E[];

  /** Non-blocking findings collected alongside the errors. */
  readonly warnings?: readonly E[];
}
