import type { IAutoMovieResolvedPieces } from "@automovie/interface";

/** Group resolved pieces once by their body number, preserving input order within each body. */
export function indexPiecesByBody(
  pieces: readonly IAutoMovieResolvedPieces[],
): ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]> {
  const byBody: Map<number, IAutoMovieResolvedPieces[]> = new Map();
  for (let i: number = 0; i < pieces.length; ++i) {
    const one: IAutoMovieResolvedPieces = pieces[i]!;
    let list: IAutoMovieResolvedPieces[] | undefined = byBody.get(one.body);
    if (list === undefined) {
      list = [];
      byBody.set(one.body, list);
    }
    list.push(one);
  }
  return byBody;
}
