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
 * @param led A body whose root goes where its mass leads it. What is read against that root does not bend where the
 *   place of the root does, so those seconds are left out. The mass is laid over what was read and leads the root in turn,
 *   so each laying would otherwise begin with all knots of the one before and add its own.
 */
export function bendsOf(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  named: Iterable<number>,
  led: number | null = null,
): readonly number[] {
  const bodies: ReadonlySet<number> = borneBodies(staging, pieces, named);
  return pieces
    .filter((entry) => bodies.has(entry.body))
    .flatMap(({ body, interval, place, attitude, coordinates, parted = [] }) => [
      interval.start,
      interval.end,
      ...[body === led ? null : place, attitude, ...coordinates, ...parted.flatMap((one) => [one.place, one.attitude])].flatMap((curve) => (curve === null ? [] : [...curve.times])),
    ]);
}
