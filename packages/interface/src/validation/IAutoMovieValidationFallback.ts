import type { IAutoMovieError } from "./IAutoMovieError";
import type { IAutoMovieValidationFailed } from "./IAutoMovieValidationFailed";

/** The requested realization failed and provides a usable alternative. */
export interface IAutoMovieValidationFallback<E extends IAutoMovieError, T>
  extends IAutoMovieValidationFailed<E> {
  /** The fallback whose limitations the operation documents. */
  readonly data: T;
}
