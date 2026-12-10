import type {
  IAutoMovieConstraintViolation,
  IAutoMovieConstraintValidation,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

/*
 * Append a nested validation's findings, warnings included, re-rooting each
 * `$input` path onto this record.
 */
export function appendNested(
  collector: IAutoMovieViolationCollector,
  validation: IAutoMovieConstraintValidation,
  reroot: (path: string) => string,
): void {
  const items: readonly IAutoMovieConstraintViolation[] =
    validation.success === false
      ? validation.violations
      : (validation.warnings ?? []);
  for (const item of items)
    collector.items.push({ ...item, path: reroot(item.path) });
}
