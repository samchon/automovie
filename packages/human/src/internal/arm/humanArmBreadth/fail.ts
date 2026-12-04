import type { IAutoMovieResultFailure } from "@automovie/interface";

/*
 * A refused deltoid support or fit with its reason.
 */
export function fail(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}
