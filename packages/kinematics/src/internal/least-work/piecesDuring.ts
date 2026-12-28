import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

/** The curves of a body that cover a whole interval, if there are any. */
export function piecesDuring(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  { start, end }: IAutoMovieMotionInterval,
  byBody?: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]>,
): IAutoMovieResolvedPieces | undefined {
  const list: readonly IAutoMovieResolvedPieces[] = byBody !== undefined
    ? (byBody.get(body) ?? [])
    : pieces;
  for (let i: number = 0; i < list.length; ++i) {
    const one: IAutoMovieResolvedPieces = list[i]!;
    if (
      (byBody !== undefined || one.body === body) &&
      one.interval.start <= start &&
      one.interval.end >= end
    )
      return one;
  }
  return undefined;
}
