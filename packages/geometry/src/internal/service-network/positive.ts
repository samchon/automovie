import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/**
 * Append the service gate's strict-positive scalar diagnostic.
 */
export function positive(
  value: number,
  path: string,
  label: string,
  out: IAutoMovieViolationAppendSink,
): void {
  if (!Number.isFinite(value) || value <= 0)
    out.push("range", path, `${label} must be > 0, but was ${value}`, value);
}
