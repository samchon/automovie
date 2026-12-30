import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

/**
 * First placement in reader order that can affect the interior of a phase.
 * Only one covering both ends can stand for the whole phase. A placement
 * before a gap or a brief override can otherwise escape a midpoint lookup.
 */
export function firstContactPieces(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieResolvedPieces | undefined {
  return pieces.find((one) => one.body === body && one.interval.start < end &&
    (one.interval.end > start ||
      (one.interval.start === start && one.interval.end === start)));
}
