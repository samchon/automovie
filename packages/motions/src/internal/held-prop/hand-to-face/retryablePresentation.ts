import type { IAutoMovieMotionError } from "@automovie/interface";

/** Only a geometric refusal can change with another arm solve or grip roll. */
export function retryablePresentation(
  errors: readonly IAutoMovieMotionError[],
): boolean {
  return errors.every(({ kind }) => kind === "reach" || kind === "rule");
}
