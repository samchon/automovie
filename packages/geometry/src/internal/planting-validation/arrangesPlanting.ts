import type { IAutoMovieConstraintValidation } from "@automovie/interface";

/**
 * Whether a cluster with these findings is still arranged. One that asks for more
 * members than find a place keeps those that do and counts the rest.
 */
export function arrangesPlanting(validation: IAutoMovieConstraintValidation): boolean {
  return validation.success !== false ||
    validation.errors.every(({ kind, path }): boolean => kind === "range" && path === "$input.count");
}
