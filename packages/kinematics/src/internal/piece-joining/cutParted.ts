import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { coverTime } from "../curve-writing/coverTime";

/**
 * Take the part between two seconds of the links that came off a body. One that comes off later is still on
 * its body there, and one that came off before is off from the begin on.
 */
export function cutParted(
  parted: NonNullable<IAutoMovieResolvedPieces["parted"]>,
  { start, end }: IAutoMovieMotionInterval,
): Pick<IAutoMovieResolvedPieces, "parted"> {
  const left = parted.flatMap(({ link, place, attitude }) => {
    const from: number = place.times[0]!;
    // A time without length begins and ends at one second, and the link is off from that on.
    if (start === end ? from > start : from >= end) return [];
    const cut = (curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve =>
      coverTime(curve, { start: Math.max(start, from), end });
    return [{ link, place: cut(place), attitude: cut(attitude) }];
  });
  return left.length === 0 ? {} : { parted: left };
}
