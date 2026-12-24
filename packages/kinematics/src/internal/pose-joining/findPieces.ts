import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

/**
 * The curves of a body that hold at a second as seen from one side, or `null` when
 * none cover it. At the border of all of them the side does not matter.
 */
export function findPieces(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieResolvedPieces | null {
  let border: IAutoMovieResolvedPieces | null = null;
  for (const one of pieces) {
    const { start, end } = one.interval;
    if (one.body !== body || second < start || second > end) continue;
    if (side === "right" ? second < end : second > start) return one;
    border ??= one;
  }
  return border;
}
