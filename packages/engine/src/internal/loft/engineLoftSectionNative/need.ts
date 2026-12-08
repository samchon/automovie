import type { IAutoMovieResult } from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";

/** Unwrap a chain result, throwing its fault as an admission refusal. */
export function need<T>(result: IAutoMovieResult<T>): T {
  if (!result.success)
    throw new AutoMovieEngineLoftAdmissionError(
      `Native split-quarter chain: ${result.reason}`,
    );
  return result.value;
}
