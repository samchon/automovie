import type { IAutoMovieConstraintValidationFailure } from "./IAutoMovieConstraintValidationFailure";
import type { IAutoMovieConstraintValidationSuccess } from "./IAutoMovieConstraintValidationSuccess";

/**
 * Result of the engine validation checks actually invoked for an artifact.
 *
 * The success discriminator means no collected error-severity violation;
 * warning-only results retain advice without failing. Failure carries the
 * complete collected violations. Selected Production ingress uses typia's
 * separate data/errors envelope and projects schema findings at its boundary;
 * this record neither shares those fields nor proves that every structural or
 * domain validator ran.
 */
export type IAutoMovieConstraintValidation =
  | IAutoMovieConstraintValidationSuccess
  | IAutoMovieConstraintValidationFailure;
