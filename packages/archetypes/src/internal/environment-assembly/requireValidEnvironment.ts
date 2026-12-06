import type {
  IAutoMovieConstraintViolation,
  IAutoMovieValidation,
} from "@automovie/interface";

/**
 * Keep the first error at the canonical support or prop gate's diagnostic path.
 */
export function requireValidEnvironment(validation: IAutoMovieValidation): void {
  if (validation.success) return;
  const error: IAutoMovieConstraintViolation | undefined =
    validation.violations.find(
      (violation: IAutoMovieConstraintViolation): boolean =>
        violation.severity !== "warning",
    );
  throw new Error(
    error === undefined
      ? "invalid environment"
      : `${error.path}: ${error.expected}`,
  );
}
