import type { IAutoMovieResolvedPieces } from "@automovie/interface";

/** Prepare the first second at which each body has curves. One without any has had its place all along. */
export function firstLaid(
  pieces: readonly IAutoMovieResolvedPieces[],
): (body: number) => number {
  return (body) => {
    const begins: readonly number[] = pieces
      .filter((one) => one.body === body)
      .map(({ interval: { start } }) => start);
    return begins.length === 0 ? -Infinity : Math.min(...begins);
  };
}
