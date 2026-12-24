import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

/** The curves of a body that cover a whole interval, if there are any. */
export function piecesDuring(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieResolvedPieces | undefined {
  return pieces.find(
    (one: IAutoMovieResolvedPieces): boolean =>
      one.body === body && one.interval.start <= start && one.interval.end >= end,
  );
}
