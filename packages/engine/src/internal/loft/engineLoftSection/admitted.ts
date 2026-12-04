import type { IAutoMovieResult } from "@automovie/interface";

/*
 * A premise failure is never interpreted as source absence.
 */
export function admitted<T>(result: IAutoMovieResult<T>): T {
  if (!result.success) throw new Error(result.reason);
  return result.value;
}
