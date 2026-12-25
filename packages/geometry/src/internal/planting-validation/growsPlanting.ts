import type { IAutoMovieConstraintValidation } from "@automovie/interface";

/**
 * Whether a recipe with these findings still grows. A plant that outgrows its caps
 * keeps what they hold and tells the rest itself.
 */
export function growsPlanting(validation: IAutoMovieConstraintValidation): boolean {
  return validation.success !== false ||
    validation.errors.every(({ path }): boolean => path.startsWith("$input.budget."));
}
