import type {
  IAutoMovieCompilerLocated,
  IAutoMovieExportError,
  IAutoMovieResult,
} from "@automovie/interface";

import { deliveryTrackError } from "./deliveryTrackError";

export function deliveryFailure(
  problem: string | IAutoMovieExportError,
  segments: readonly (string | number)[] = ["delivery"],
  kind: IAutoMovieExportError["kind"] = "binding",
  value: IAutoMovieExportError["value"] = null,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerLocated<IAutoMovieExportError>> {
  const error: IAutoMovieExportError = typeof problem === "string"
    ? deliveryTrackError(
        kind,
        segments.length === 1 ? String(segments[0]) : JSON.stringify(segments),
        value,
        "One reproducible transfer within the declared budgets",
        problem,
        "Check the acquired revision, bindings, source observations and conversion budgets.",
      )
    : problem;
  return {
    success: false,
    value: null,
    errors: [{ ...error, segments, sources: [], iterations: [] }],
  };
}
