import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/**
 * Append the service gate's inclusive-zero scalar diagnostic.
 */
export function nonNegative(
  value: number,
  path: string,
  label: string,
  out: IAutoMovieViolationAppendSink,
): void {
  if (!Number.isFinite(value) || value < 0)
    out.push("range", path, `${label} must be >= 0, but was ${value}`, value);
}
