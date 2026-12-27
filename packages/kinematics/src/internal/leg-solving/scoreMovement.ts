import type {
  AutoMovieStagingRank,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { fillCells } from "../least-work/fillCells";
import { isRateLimit } from "../schedule-setting/isRateLimit";
import { addressKey } from "../staging-reading/addressKey";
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
 * A distance that was asked for and not read counts as a miss without an end in each of its cells.
 * Nothing bounds how near the pair has come, so losing the reading is never better than any distance
 * that was read. Two pairs can share an opponent, so each reading counts by itself.
 *
 * @param checked What the check of the movement has found.
 * @param isCounted Which misses count. Absent, all of them do.
 */
export function scoreMovement(
  { statements }: Pick<IAutoMovieResolvedStaging, "statements">,
  { answers }: Pick<AutoMovieKinematicsBaseChecking.IChecked, "answers">,
  isCounted: (miss: IMissed) => boolean = () => true,
): IMovementScore {
  const found: Map<AutoMovieStagingRank, number[]> = new Map();
  /** Numbers of the statements by their address, made for the first reading that is missing. */
  let numbers: ReadonlyMap<string, number> | undefined;
  for (const { untested } of answers.clearances)
    for (const { of, interval } of untested) {
      const statement: number = of.type === "statement"
        ? (numbers ??= new Map(statements.map(({ address }, number) => [addressKey(address), number])))
            .get(addressKey(of.statement)) ?? -1
        : -1;
      if (!isCounted({ of, statement })) continue;
      const rank: AutoMovieStagingRank | null = rankOf(statements, { of, statement });
      if (rank === null) continue;
      let own = found.get(rank);
      if (own === undefined) found.set(rank, own = []);
      for (const weight of fillCells(interval, () => Infinity).weights)
        own.push(weight);
    }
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
        let own = found.get(rank);
        for (const weight of miss.cells.weights) {
          if (!(weight > 1)) continue;
          if (own === undefined) found.set(rank, own = []);
          own.push(Math.ceil(weight));
        }
      }
  return Array.from(found, ([rank, misses]): IMovementScore.IRank => ({ rank, misses: misses.sort((
    a,
    b,
  ) => (a < b ? 1 : a > b ? -1 : 0)) })).sort(
    (a, b) => (a.rank < b.rank ? -1 : 1),
  );
}

/** What is not met, or not known to be met. */
type IMissed = Pick<AutoMovieKinematicsBaseChecking.IMiss, "of" | "statement">;

/** The strength of what is missed, or `null` when it does not count. */
function rankOf(
  statements: IAutoMovieResolvedStaging["statements"],
  { of, statement }: IMissed,
): AutoMovieStagingRank | null {
  if (statement >= 0) {
    const { rank, statement: stated } = statements[statement]!;
    // What has no rank and is no addition holds as the ranges of the rig do.
    return rank ?? (stated.type === "addition" ? null : -Infinity);
  }
  if (of.type !== "limit") return -Infinity;
  if (isRateLimit({ of })) return Infinity;
  if (of.field === "support")
    return AutoMovieKinematicsStagingReading.defaultRank({ of: "balance" });
  return of.field === "clearance"
    ? AutoMovieKinematicsStagingReading.defaultRank({ of: "clearance" })
    : -Infinity;
}
