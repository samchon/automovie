import type { IAutoMovieResult } from "@automovie/interface";

/** Read each refusal's reason for a string-based exception or diagnosis. */
export function humanResultReason(result: IAutoMovieResult.IFailure): string {
  return result.errors.map(({ reason }): string => reason).join("\n");
}
