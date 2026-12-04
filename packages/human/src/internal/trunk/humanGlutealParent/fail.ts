import type { IAutoMovieResultFailure } from "@automovie/interface";

/*
 * A failed contact read with its reason.
 */
export function fail(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}
