import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/*
 * A missing value is reported like a non-positive one, for unvalidated JSON.
 */
export function validateBuiltPopulationPositive(
  value: number | undefined,
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (value === undefined || value <= 0)
    collector.push(
      "range",
      path,
      `${label} must be > 0, but was ${value}`,
      value ?? null,
    );
}
