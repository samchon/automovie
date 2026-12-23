import type { IAutoMovieResolvedDuration } from "@automovie/interface";

/**
 * Seconds that are wanted for a duration, or `null` when nobody wants any.
 *
 * @param prefers What the duration states. A curve is refused before.
 * @param wanted Seconds that the poses decide, absent when they were not worked out.
 */
export function wishSeconds(
  prefers: IAutoMovieResolvedDuration["prefers"],
  wanted: number | undefined,
): number | null {
  if (typeof prefers === "number") return prefers;
  if (wanted !== undefined) return wanted;
  return prefers !== null && "distance" in prefers ? prefers.seconds : null;
}
