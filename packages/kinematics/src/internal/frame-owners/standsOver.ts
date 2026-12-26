import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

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
  return [...borneBodies(staging, pieces, named)].every((body: number): boolean => {
    const [own, other]: readonly IAutoMovieResolvedPieces[] = pieces.filter((one) =>
      one.body === body && one.interval.start < end && start < one.interval.end);
    if (own === undefined || other !== undefined || start < own.interval.start || own.interval.end < end) return false;
    return [own.place, own.attitude, ...own.coordinates, ...(own.parted ?? []).flatMap((one) => [one.place, one.attitude])]
      .every((curve) => curve === null || isLevel(curve));
  });

  /** Whether the pieces of a curve that reach into the interval all have one value. */
  function isLevel({ times, coefficients, repeats, width }: IAutoMovieStagedCurve): boolean {
    if (repeats !== undefined) return false;
    let first: number = -1;
    for (let piece: number = 0; piece + 1 < times.length; ++piece) {
      if (times[piece + 1]! <= start || end <= times[piece]!) continue;
      if (first === -1) first = piece;
      for (let axis: number = 0; axis < width; ++axis) {
        const at: number = 4 * (width * piece + axis);
        if (coefficients[at]! !== coefficients[4 * (width * first + axis)]! ||
          coefficients[at + 1]! !== 0 || coefficients[at + 2]! !== 0 || coefficients[at + 3]! !== 0) return false;
      }
    }
    return true;
  }
}
