import type {
  IAutoMovieConstraintError,
  IAutoMovieConstraintValidation,
} from "@automovie/interface";

/**
 * Keep the first error at the canonical support or prop gate's diagnostic path.
 */
export function requireValidEnvironment(validation: IAutoMovieConstraintValidation): void {
  if (validation.success) return;
  const error: IAutoMovieConstraintError | undefined = validation.errors[0];
  throw new Error(
    error === undefined
      ? "invalid environment"
      : `${error.path}: ${error.expected}`,
  );
}
