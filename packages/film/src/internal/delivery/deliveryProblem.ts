import type { IAutoMovieExportError } from "@automovie/interface";

import { deliveryTrackError } from "./deliveryTrackError";

/** Tell what is wrong at one address of a delivery, with the general expectation and fix. */
export function deliveryProblem(
  reason: string,
  segments: readonly (string | number)[],
  kind: IAutoMovieExportError["kind"] = "binding",
  value: IAutoMovieExportError["value"] = null,
): IAutoMovieExportError {
  return deliveryTrackError(
    kind,
    segments.length === 1 ? String(segments[0]) : JSON.stringify(segments),
    value,
    "One reproducible transfer within the declared budgets",
    reason,
    "Check the acquired revision, bindings, source observations and conversion budgets.",
  );
}
