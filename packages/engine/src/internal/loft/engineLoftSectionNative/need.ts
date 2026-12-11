import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type { IAutoMovieGeometryError } from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";

/** Unwrap a chain result, throwing its fault as an admission refusal. */
export function need<T>(result: IAutoMovieGeometryError.IResult<T>): T {
  if (!result.success)
    throw new AutoMovieEngineLoftAdmissionError(
      `Native split-quarter chain: ${readGeometryFailureReason(result)}`,
    );
  if (result.value === null)
    throw new AutoMovieEngineLoftAdmissionError("Native split-quarter chain has no admitted geometry.");
  return result.value;
}
