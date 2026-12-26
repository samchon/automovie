import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { borneBodies } from "./borneBodies";

/**
 * Seconds at which one of some bodies bends, or one that bears it. They stand in no order and
 * may repeat.
 *
 * @param pieces The curves of the bodies, each in the axes of what holds it.
 */
export function bendsOf(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  named: Iterable<number>,
): readonly number[] {
  const bodies: ReadonlySet<number> = borneBodies(staging, pieces, named);
  return pieces
    .filter((entry) => bodies.has(entry.body))
    .flatMap(({ interval, place, attitude, coordinates, parted = [] }) => [
      interval.start,
      interval.end,
      ...[place, attitude, ...coordinates, ...parted.flatMap((one) => [one.place, one.attitude])].flatMap((curve) => (curve === null ? [] : [...curve.times])),
    ]);
}
