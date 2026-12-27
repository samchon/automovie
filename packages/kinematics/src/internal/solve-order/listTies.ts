import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { prepareWays } from "../staging-reading/prepareWays";
import { rigTies } from "./rigTies";

/**
 * List what the rigs of a staging tie, body by body.
 *
 * @param roots The numbering of the unknowns, by `numberUnknowns`.
 * @param ways The ways of the staging with each body at its own place, by `prepareWays`.
 */
export function listTies(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  ways: ReturnType<typeof prepareWays> = prepareWays(staging, roots, []),
): readonly IAutoMovieResolvedReads.ITie[] {
  return staging.bodies.flatMap((_, body) =>
    rigTies(staging, roots, body, ways, true).map(
      ({ by, reads, unknowns, moves }) => ({
        by,
        moves,
        reads: Int32Array.from(new Set(reads)).sort(),
        unknowns: Int32Array.from(unknowns),
      }),
    ),
  );
}
