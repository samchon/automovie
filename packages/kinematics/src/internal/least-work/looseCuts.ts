import type { IAutoMovieResolvedPieces } from "@automovie/interface";

/** Every piece boundary is a cut, even when the body belongs to a different group. */
export function looseCuts(
  was: readonly IAutoMovieResolvedPieces[],
  is: readonly IAutoMovieResolvedPieces[],
): readonly number[] {
  if (was === is) return [];
  if (was.length === is.length && was.every((piece, index) => {
    const other = is[index]!;
    return piece === other || (Object.is(piece.interval.start, other.interval.start) &&
      Object.is(piece.interval.end, other.interval.end));
  })) return [];
  const old = boundaries(was);
  const next = boundaries(is);
  const changed: number[] = [];
  for (const second of old.values()) if (!Object.is(next.get(second), second)) changed.push(second);
  for (const second of next.values()) if (!old.has(second)) changed.push(second);
  return changed;
}

/** Stable sorting in cutSeconds retains the first sign of a zero seam. */
function boundaries(pieces: readonly IAutoMovieResolvedPieces[]): Map<number, number> {
  const cuts = new Map<number, number>();
  for (const { interval } of pieces) {
    if (!cuts.has(interval.start)) cuts.set(interval.start, interval.start);
    if (!cuts.has(interval.end)) cuts.set(interval.end, interval.end);
  }
  return cuts;
}
