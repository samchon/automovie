import type { IAutoMovieViolationCollector } from "@automovie/interface";

/**
 * Reject an empty trimmed profile/trait label.
 *
 * Capability metadata shares one nonblank identity/name predicate.
 *
 * The authored spelling is not trimmed or renamed.
 *
 * Faults preserve caller label/path and original string.
 *
 * S characters drive trim work and temporary text.
 *
 * Profile ids/names use the same check for current input.
 *
 * Only collector rows remain and no name registry is retained.
 */
export function nonBlank(
  value: string,
  path: string,
  label: string,
  collector: IAutoMovieViolationCollector,
): void {
  if (value.trim().length === 0)
    collector.push("type", path, `${label} must be non-blank`, value);
}
