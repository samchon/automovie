import type { IAutoMovieViolationCollector } from "@automovie/interface";

/**
 * Report an already-seen string, then record it in the supplied set.
 *
 * The caller chooses profile-wide or per-profile trait scope.
 *
 * Duplicates are diagnosed without deleting or reordering traits.
 *
 * The supplied set is mutated and later duplicate paths are reported.
 *
 * Expected set lookup/insert costs depend on string hashing.
 *
 * One caller-owned set shares first-seen identity within its declared scope.
 *
 * The caller owns/releases the set and diagnostics; no global registry is
 * created.
 */
export function unique(
  seen: Set<string>,
  value: string,
  path: string,
  label: string,
  collector: IAutoMovieViolationCollector,
): void {
  if (seen.has(value))
    collector.push("type", path, `${label} must be unique`, value);
  seen.add(value);
}
