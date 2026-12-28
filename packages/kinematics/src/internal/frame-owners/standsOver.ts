import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { groupPieces } from "../piece-joining/groupPieces";
import { isStill } from "../staged-motion/isStill";
import { borneBodies } from "./borneBodies";

/**
 * Whether no curve of some bodies, and of all that bear them, changes within an interval.
 *
 * Its first second is read from the right, so what moves until then may stand from then on.
 *
 * @param pieces The curves of the bodies, each in the axes of what holds it.
 * @param named Numbers of the bodies. The world is none of them.
 */
export function standsOver(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  named: Iterable<number>,
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  const groups = groupPieces(pieces);
  return [...borneBodies(staging, groups, named)].every((
    body: number,
  ): boolean => {
    const [own, other]: readonly IAutoMovieResolvedPieces[] = (groups.get(body) ?? []).filter((
      one,
    ) =>
      one.interval.start < end && start < one.interval.end);
    if (
      own === undefined || other !== undefined || start < own.interval.start || own.interval.end < end
    )
      return false;
    return [own.place, own.attitude, ...own.coordinates, ...(own.parted ?? []).flatMap((
      one,
    ) => [one.place, one.attitude])]
      .every((curve) => curve === null || isLevel(curve));
  });

  /** Whether the pieces of a curve that reach into the interval all have one value. */
  function isLevel(
    { times, coefficients, repeats, width, terminal }: IAutoMovieStagedCurve,
  ): boolean {
    if (repeats !== undefined) return false;
    // The query reads the right side at start and the left side at end.
    // A shorter curve can already have entered its final hold between them.
    const finish = times[times.length - 1]!;
    if (start >= finish) return true;
    let [first, last]: [number, number] = [0, times.length - 1];
    while (first < last && times[first + 1]! <= start) ++first;
    while (first < last && end <= times[last - 1]!) --last;
    if (terminal && finish < end)
      for (let c = 0; c < width; ++c)
        if (terminal[c] !== coefficients[4 * (first * width + c)]) return false;
    return isStill(
      coefficients.subarray(4 * width * first, 4 * width * last),
      width,
    );
  }
}
