import type {
  IAutoMovieCompilerLocated,
  IAutoMovieExportError,
  IAutoMovieResult,
} from "@automovie/interface";

import { deliveryProblem } from "./deliveryProblem";

export function deliveryFailure(
  problem: string | IAutoMovieExportError,
  segments: readonly (string | number)[] = ["delivery"],
  kind: IAutoMovieExportError["kind"] = "binding",
  value: IAutoMovieExportError["value"] = null,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerLocated<IAutoMovieExportError>> {
  const error: IAutoMovieExportError = typeof problem === "string"
    ? deliveryProblem(problem, segments, kind, value)
    : problem;
  return {
    success: false,
    value: null,
    errors: [{ ...error, segments, sources: [], iterations: [] }],
  };
}
