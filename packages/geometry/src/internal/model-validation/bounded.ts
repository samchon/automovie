import type { IAutoMovieViolationCollector } from "@automovie/interface";

/**
 * Delegate a finite inclusive scalar interval to collector.range.
 *
 * The field owner supplies restitution's interval and this wrapper preserves
 * diagnostics.
 *
 * No clamping or default changes invalid authored values.
 *
 * Supplied endpoints/path/label and append-only effect are stated.
 *
 * Constant scalar work plus failure text follows collector.range.
 *
 * Capability checks reuse the canonical collector interval semantics.
 *
 * Only caller-owned diagnostics remain and no resource is retained.
 */
export function bounded(
  value: number,
  min: number,
  max: number,
  path: string,
  label: string,
  collector: IAutoMovieViolationCollector,
): void {
  return collector.range(path, value, min, max, label);
}
