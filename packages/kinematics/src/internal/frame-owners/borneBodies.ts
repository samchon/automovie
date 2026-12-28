import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { groupPieces } from "../piece-joining/groupPieces";
import { holderLink } from "./holderLink";

/** Numbers of some bodies and of all that bear them at any second of a movement. */
export function borneBodies(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[] | ReturnType<typeof groupPieces>,
  named: Iterable<number>,
): ReadonlySet<number> {
  const bodies: Set<number> = new Set(named);
  if (!bodies.size) return bodies;
  const groups = pieces instanceof Map ? pieces : groupPieces(pieces);
  // A set takes what is added while it is walked, so the walk ends at what nothing bears.
  for (const body of bodies)
    for (const { holder } of groups.get(body) ?? []) {
      const bearer: number = holder === -1
        ? -1
        : (holderLink(staging, body, holder)?.body ?? -1);
      if (bearer !== -1) bodies.add(bearer);
    }
  return bodies;
}
