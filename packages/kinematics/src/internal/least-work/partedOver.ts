import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPartedPieces,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

const NONE: readonly IAutoMovieResolvedPartedPieces[] = [];

/** The links of a body that are off in an interval, also those that come off inside it. */
export function partedOver(
  own: IAutoMovieResolvedPieces | undefined,
  { start, end }: IAutoMovieMotionInterval,
): readonly IAutoMovieResolvedPartedPieces[] {
  return (
    own?.parted?.filter(
      ({ place: { times } }) => times[0]! <= start || times[0]! < end,
    ) ?? NONE
  );
}
