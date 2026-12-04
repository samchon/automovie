import type { IAutoMovieResultFailure } from "@automovie/interface";

/*
 * A refused mass source read with its reason.
 */
export function fail(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}
