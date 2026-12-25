import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { holderLink } from "./holderLink";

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
  const bodies: Set<number> = new Set(named);
  // A set takes what is added while it is walked, so the walk ends at what nothing bears.
  for (const body of bodies)
    for (const { holder } of pieces.filter((entry) => entry.body === body)) {
      const bearer: number = holder === -1
        ? -1
        : (holderLink(staging, body, holder)?.body ?? -1);
      if (bearer !== -1) bodies.add(bearer);
    }
  return pieces
    .filter((entry) => bodies.has(entry.body))
    .flatMap(({ interval, place, attitude, coordinates, parted = [] }) => [
      interval.start,
      interval.end,
      ...[place, attitude, ...coordinates, ...parted.flatMap((one) => [one.place, one.attitude])].flatMap((curve) => (curve === null ? [] : [...curve.times])),
    ]);
}
