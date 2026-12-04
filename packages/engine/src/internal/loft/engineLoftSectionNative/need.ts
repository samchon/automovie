import type { IAutoMovieResult } from "@automovie/interface";
import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";

/*
 * A chain fault is an admission refusal for the readers that require a section.
 */
export function need<T>(result: IAutoMovieResult<T>): T {
  if (!result.success)
    throw new AutoMovieEngineLoftAdmissionError(
      `Native split-quarter chain: ${result.reason}`,
    );
  return result.value;
}
