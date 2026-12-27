import type { IAutoMovieResolvedPieces } from "@automovie/interface";

/** Whether no entry of a body moves a coordinate and all of them leave it at the same number. */
export function standsStill(
  entries: readonly IAutoMovieResolvedPieces[],
  coordinate: number,
): boolean {
  return entries.every((entry) =>
    entry.coordinates[coordinate] === null && Object.is(entry.still[coordinate], entries[0]!.still[coordinate]));
}
