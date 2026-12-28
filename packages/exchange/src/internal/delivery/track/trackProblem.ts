import type { IAutoMovieExportError } from "@automovie/interface";

import { exportError } from "../admission/exportError";

/** Tell what is wrong with one channel, with the general expectation and fix. */
export function trackProblem(
  reason: string,
  path: readonly string[],
  kind: IAutoMovieExportError["kind"] = "binding",
  value: IAutoMovieExportError["value"] = null,
): IAutoMovieExportError {
  return exportError(
    kind,
    path.length === 1 ? path[0]! : JSON.stringify(path),
    value,
    "One reproducible transfer within the declared budgets",
    reason,
    "Check the acquired revision, bindings, source observations and conversion budgets.",
  );
}
