import type { IAutoMovieResolvedDuration } from "@automovie/interface";

/**
 * Seconds that are wanted for a duration, or `null` when nobody wants any.
 *
 * @param prefers What the duration states.
 * @param wanted Seconds that the poses decide, or that a curve gives. Absent for a distance or a
 *   way that was not worked out, and for a curve of which no key comes.
 */
export function wishSeconds(
  prefers: IAutoMovieResolvedDuration["prefers"],
  wanted: number | undefined,
): number | null {
  if (typeof prefers === "number") return prefers;
  if (wanted !== undefined) return wanted;
  return prefers !== null && prefers.type === "reach" ? prefers.seconds : null;
}
