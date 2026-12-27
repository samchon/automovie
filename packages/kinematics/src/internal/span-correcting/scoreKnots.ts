import type {
  AutoMovieStagingRank,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IMovementScore } from "../leg-solving/IMovementScore";
import type { ISolvedKnot } from "./ISolvedKnot";

/**
 * Tell how far some knots miss the places that are asked there, as numbers that `compareScores` can compare.
 *
 * Each answer that misses a place or a turn counts by how many thousandths of its tolerance it misses, rounded up, so
 * rounding decides nothing. One that was left undecided or untested counts as a miss without an end. A miss of a speed
 * counts nothing, because the rates follow the places.
 */
export function scoreKnots(
  { statements, staging: { tolerance } }: Pick<IAutoMovieResolvedStaging, "statements" | "staging">,
  knots: readonly ISolvedKnot[],
): IMovementScore {
  const found: Map<AutoMovieStagingRank, number[]> = new Map();
  for (const { parts } of knots)
    for (const { answers } of parts)
      for (const { statement, outcome } of answers) {
        if (outcome.type === "met") continue;
        let miss: number = Infinity;
        if (outcome.type === "nearest" || outcome.type === "impossible") {
          const { value, unit } = outcome.remains;
          if (unit !== "m" && unit !== "deg") continue;
          miss = Math.ceil((1000 * Math.abs(value)) / (unit === "m" ? tolerance.distance : tolerance.angle));
        }
        const rank: AutoMovieStagingRank = statements[statement]?.rank ?? -Infinity;
        const own: number[] | undefined = found.get(rank);
        if (own === undefined) found.set(rank, [miss]);
        else own.push(miss);
      }
  return Array.from(found, ([rank, misses]): IMovementScore.IRank => ({
    rank,
    misses: misses.sort((a, b) => (a < b ? 1 : a > b ? -1 : 0)),
  })).sort((a, b) => (a.rank < b.rank ? -1 : 1));
}
