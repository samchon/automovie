import type { IAutoMovieResolvedPieces } from "@automovie/interface";

/** Gather the pieces of each body once, keeping the input order within each body. */
export function groupPieces(
  pieces: readonly IAutoMovieResolvedPieces[],
): Map<number, IAutoMovieResolvedPieces[]> {
  const groups: Map<number, IAutoMovieResolvedPieces[]> = new Map();
  for (const piece of pieces) {
    const { body } = piece;
    const own = groups.get(body);
    if (own === undefined) groups.set(body, [piece]);
    else own.push(piece);
  }
  return groups;
}
