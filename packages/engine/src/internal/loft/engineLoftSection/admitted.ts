import type { IAutoMovieResult } from "@automovie/interface";

/**
 * Unwrap a successful result, throwing its reason otherwise.
 *
 * A failed premise is never read as an absent source.
 */
export function admitted<T>(result: IAutoMovieResult<T>): T {
  if (!result.success) throw new Error(result.reason);
  return result.value;
}
