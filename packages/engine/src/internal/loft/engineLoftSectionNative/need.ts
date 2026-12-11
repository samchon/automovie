import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type { IAutoMovieResult, IAutoMovieGeometryError } from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";

/** Unwrap a chain result, throwing its fault as an admission refusal. */
export function need<T>(result: IAutoMovieResult<T, IAutoMovieGeometryError>): T {
  if (!result.success)
    throw new AutoMovieEngineLoftAdmissionError(
      `Native split-quarter chain: ${readGeometryFailureReason(result)}`,
    );
  return result.value;
}
