import type { IAutoMovieError } from "./IAutoMovieError";
import type { IAutoMovieValidationFailed } from "./IAutoMovieValidationFailed";
import type { IAutoMovieValidationFallback } from "./IAutoMovieValidationFallback";
import type { IAutoMovieValidationPassed } from "./IAutoMovieValidationPassed";

/** A realized SDK value or its collected errors and declared fallback. */
export type IAutoMovieValidation<
  T,
  E extends IAutoMovieError = IAutoMovieError,
  Fallback = never,
> = IAutoMovieValidation.ISuccess<T, E> | IAutoMovieValidation.IFailure<E, Fallback>;

/** Branch shapes of a public SDK validation. */
export namespace IAutoMovieValidation {
  /** The operation realized its requested value. */
  export type ISuccess<T, E extends IAutoMovieError> =
    IAutoMovieValidationPassed<T, E>;

  /** A failure exposes data only when its operation supplies a fallback. */
  export type IFailure<E extends IAutoMovieError, Fallback = never> =
    [Fallback] extends [never]
      ? IAutoMovieValidationFailed<E>
      : IAutoMovieValidationFallback<E, Fallback>;
}
