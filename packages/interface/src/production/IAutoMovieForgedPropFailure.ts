import type { IAutoMovieConstraintViolation } from "../validation/IAutoMovieConstraintViolation";

/**
 * The spec broke a contract; every violation is listed for the correction
 * round and no prop was accepted.
 */
export interface IAutoMovieForgedPropFailure {
  /** Discriminator. */
  success: false;

  /** Every violation found, with paths into the spec (`$input...`). */
  violations: IAutoMovieConstraintViolation[];
}
