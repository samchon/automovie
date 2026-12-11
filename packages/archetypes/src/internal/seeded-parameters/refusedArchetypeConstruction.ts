import type { IAutoMovieArchetypeError, IAutoMovieValidation } from "@automovie/interface";

/** Publish actionable construction findings without carrying exception state. */
export function refusedArchetypeConstruction(
  errors: readonly IAutoMovieArchetypeError[],
  pathOf: (axis: string) => string = (axis) => axis,
): IAutoMovieValidation.IFailure<IAutoMovieArchetypeError> {
  return {
    success: false,
    errors: errors.map(({
      archetype, axis, domain, expected, feasible, fix, kind, path, reason, severity, value, location,
    }) => ({
      archetype, axis, domain, expected, feasible, fix, kind,
      path: `$input.${pathOf(path)}`, reason, severity, value,
      ...(location === undefined ? {} : { location }),
    })),
  };
}
