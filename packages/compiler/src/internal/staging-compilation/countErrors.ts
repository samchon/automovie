import type { IAutoMovieStagingResult } from "@automovie/interface";

/** How many errors an answer names. A success names none. */
export function countErrors(answer: IAutoMovieStagingResult<unknown, unknown>): number {
  return answer.success ? 0 : answer.errors.length;
}
