import type { IAutoMovieConstraintViolation } from "./IAutoMovieConstraintViolation";

/** No collected error-severity violation. */
export interface IAutoMovieConstraintValidationSuccess {
  /** Discriminator. */
  success: true;

  /**
   * `"warning"`-severity violations that did not block success: physical
   * implausibilities the author may accept or correct. Present only when the
   * run produced warnings; absent when everything was clean.
   */
  warnings?: IAutoMovieConstraintViolation[];
}
