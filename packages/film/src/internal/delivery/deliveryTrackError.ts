import type { IAutoMovieExportError } from "@automovie/interface";

/** Construct a finding without retaining source records or binary data. */
export function deliveryTrackError(
  kind: IAutoMovieExportError["kind"],
  path: string,
  value: IAutoMovieExportError["value"],
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieExportError {
  return {
    domain: "export",
    kind,
    severity: "error",
    path,
    value,
    expected,
    reason,
    fix,
  };
}
