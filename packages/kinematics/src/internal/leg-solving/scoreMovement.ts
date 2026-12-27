import type {
  AutoMovieStagingRank,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { isRateLimit } from "../schedule-setting/isRateLimit";
import type { IMovementScore } from "./IMovementScore";

/**
 * Tell how well a movement meets what is asked, as numbers that can be compared.
 *
 * Every miss counts once for each cell of time that it touches. One number for a whole interval
 * would hide what a repair has mended in a part of it. As the cells are the same for every
 * movement of a staging, a further knot changes no number by itself.
 *
 * What an addition misses counts nothing, because an addition gives way to every wish.
 *
 * @param checked What the check of the movement has found.
 * @param isCounted Which misses count. Absent, all of them do.
 */
export function scoreMovement(
  { statements }: Pick<IAutoMovieResolvedStaging, "statements">,
  { answers }: Pick<AutoMovieKinematicsBaseChecking.IChecked, "answers">,
  isCounted: (miss: IMiss) => boolean = () => true,
): IMovementScore {
  const found: Map<AutoMovieStagingRank, number[]> = new Map();
  for (
    const list of
    [answers.requirements, answers.supports, answers.clearances]
  )
    for (const { violations } of list)
      for (const miss of violations) {
        if (!isCounted(miss)) continue;
        const rank: AutoMovieStagingRank | null = rankOf(statements, miss);
        if (rank === null) continue;
        // A cell is allowed to miss by its tolerance.
        const over: readonly number[] = Array.from(miss.cells.weights).filter(
          (weight) => weight > 1,
        );
        if (over.length === 0) continue;
        found.set(rank, [...(found.get(rank) ?? []), ...over.map(Math.ceil)]);
      }
  return Array.from(found, ([rank, misses]): IMovementScore.IRank => ({ rank, misses: misses.sort((
    a,
    b,
  ) => (a < b ? 1 : a > b ? -1 : 0)) })).sort(
    (a, b) => (a.rank < b.rank ? -1 : 1),
  );
}

type IMiss = AutoMovieKinematicsBaseChecking.IMiss;

/** The strength of what is missed, or `null` when it does not count. */
function rankOf(
  statements: IAutoMovieResolvedStaging["statements"],
  { of, statement }: IMiss,
): AutoMovieStagingRank | null {
  if (statement >= 0) {
    const { rank, statement: stated } = statements[statement]!;
    // What has no rank and is no addition holds as the ranges of the rig do.
    return rank ?? (stated.type === "addition" ? null : -Infinity);
  }
  if (of.type !== "limit") return -Infinity;
  if (isRateLimit({ of })) return Infinity;
  if (of.field === "support") return AutoMovieKinematicsStagingReading.defaultRank({ of: "balance" });
  return of.field === "clearance"
    ? AutoMovieKinematicsStagingReading.defaultRank({ of: "clearance" })
    : -Infinity;
}
