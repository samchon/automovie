import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IRigFinding } from "./IRigFinding";

/** The errors of an answer, none of a success. */
export function errorsOf(
  result: IAutoMovieStagingResult<unknown, unknown>,
): readonly IRigFinding[] {
  return result.success ? [] : result.errors;
}
