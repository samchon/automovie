import type { IAutoMovieViolationCollector } from "@automovie/interface";

/**
 * Require positive capability mass/durability values.
 *
 * One scalar owner serves destruction metadata.
 *
 * Explicit zero/negative values are refused rather than replaced.
 *
 * Strict positivity and field-relative diagnostics are stated.
 *
 * Constant scalar comparisons plus failure text are required.
 *
 * Capability variants share this predicate for their positive fields.
 *
 * Only collector rows remain with no simulated response state.
 */
export function positive(
  value: number,
  path: string,
  label: string,
  collector: IAutoMovieViolationCollector,
): void {
  if (value <= 0)
    collector.push("range", path, `${label} must be positive`, value);
}
