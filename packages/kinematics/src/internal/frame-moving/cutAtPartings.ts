import type { IAutoMovieResolvedPieces } from "@automovie/interface";

/**
 * Cut the entries of a movement where a link comes off inside of one, so that each entry names just the
 * links that are off all along it.
 *
 * The curves stay as they are. Where every link is off from the begin of its entry on, the entries
 * themselves are answered.
 */
export function cutAtPartings(
  pieces: readonly IAutoMovieResolvedPieces[],
): readonly IAutoMovieResolvedPieces[] {
  const isLate = ({ interval, parted = [] }: IAutoMovieResolvedPieces): boolean =>
    parted.some(({ place }) => place.times[0]! > interval.start);
  if (!pieces.some(isLate)) return pieces;
  return pieces.flatMap((one): readonly IAutoMovieResolvedPieces[] => {
    if (!isLate(one)) return [one];
    const { parted = [], interval, ...rest } = one;
    const starts: readonly number[] = [
      ...new Set([interval.start, ...parted.map(({ place }) => place.times[0]!)]),
    ].filter((second) => interval.start <= second && second < interval.end).sort((a, b) => a - b);
    return starts.map((start, index) => {
      const off = parted.filter(({ place }) => place.times[0]! <= start);
      return {
        ...rest,
        interval: { start, end: starts[index + 1] ?? interval.end },
        ...(off.length > 0 && { parted: off }),
      };
    });
  });
}
