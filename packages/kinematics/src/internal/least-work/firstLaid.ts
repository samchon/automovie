import type { IAutoMovieResolvedPieces } from "@automovie/interface";

/** Prepare the first second at which each body has curves. One without any has had its place all along. */
export function firstLaid(
  pieces: readonly IAutoMovieResolvedPieces[],
): (body: number) => number {
  const earliest: Map<number, number> = new Map();
  for (let i: number = 0; i < pieces.length; ++i) {
    const one: IAutoMovieResolvedPieces = pieces[i]!;
    const prev: number | undefined = earliest.get(one.body);
    if (prev === undefined || one.interval.start < prev)
      earliest.set(one.body, one.interval.start);
  }
  return (body: number): number => earliest.get(body) ?? -Infinity;
}
