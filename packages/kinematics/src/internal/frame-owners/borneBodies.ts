import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { holderLink } from "./holderLink";

/** Numbers of some bodies and of all that bear them at any second of a movement. */
export function borneBodies(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  named: Iterable<number>,
): ReadonlySet<number> {
  const bodies: Set<number> = new Set(named);
  // A set takes what is added while it is walked, so the walk ends at what nothing bears.
  for (const body of bodies)
    for (const { holder } of pieces.filter((entry) => entry.body === body)) {
      const bearer: number = holder === -1
        ? -1
        : (holderLink(staging, body, holder)?.body ?? -1);
      if (bearer !== -1) bodies.add(bearer);
    }
  return bodies;
}
