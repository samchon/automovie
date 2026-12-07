import type { IAutoMovieResultFailure } from "@automovie/interface";

/**
 * A refused result carrying its reason.
 *
 * @param reason Why the input was refused.
 * @returns The failure record.
 */
export function humanResultFailure(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}
