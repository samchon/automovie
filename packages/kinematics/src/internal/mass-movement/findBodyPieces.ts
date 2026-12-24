import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

/**
 * Find the curves that hold for a body over an interval, by its middle, because its ends
 * may be shared with the curves before and behind.
 */
export function findBodyPieces(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieResolvedPieces | undefined {
  const middle: number = (start + end) / 2;
  return pieces.find(
    (one) => one.body === body && one.interval.start <= middle && middle <= one.interval.end,
  );
}
