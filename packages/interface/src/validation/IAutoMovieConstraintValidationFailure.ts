import type { IAutoMovieConstraintViolation } from "./IAutoMovieConstraintViolation";

/** One or more collected violations have error severity. */
export interface IAutoMovieConstraintValidationFailure {
  /** Discriminator. */
  success: false;

  /** Every violation found, across all tiers that ran. Non-empty. */
  violations: IAutoMovieConstraintViolation[];
}
