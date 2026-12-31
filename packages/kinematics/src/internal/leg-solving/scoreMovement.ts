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
import { compareScores } from "./compareScores";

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
 * Beside another score the ranks are read from the strongest one on. Where all stronger ones are alike, a miss above
 * the greatest one of the other score makes this movement worse, whatever else it misses. The answer then ends with
 * that rank. `compareScores` says of it what it would say of the whole score, but it is no score to compare others with.
 *
 * @param checked What the check of the movement has found.
 * @param isCounted Which misses count. Absent, all of them do.
 * @param against Score of another movement. A score that is as good or better is always whole.
 */
export function scoreMovement(
  { statements }: Pick<IAutoMovieResolvedStaging, "statements">,
  { answers }: Pick<AutoMovieKinematicsBaseChecking.IChecked, "answers">,
  isCounted: (miss: IMissed) => boolean = () => true,
  against?: IMovementScore,
): IMovementScore {
  /** The cells of each miss by its rank. They are read when their rank is. */
  const found: Map<AutoMovieStagingRank, (() => Float64Array)[]> = new Map();
  const add = (miss: IMissed, cells: () => Float64Array): void => {
    if (!isCounted(miss)) return;
    const rank: AutoMovieStagingRank | null = rankOf(statements, miss);
    if (rank === null) return;
    const own = found.get(rank);
    if (own === undefined) found.set(rank, [cells]);
    else own.push(cells);
  };
  /** Numbers of the statements by their address, made for the first reading that is missing. */
  let numbers: ReadonlyMap<string, number> | undefined;
  for (const { untested } of answers.clearances)
    for (const { of, interval } of untested) {
      const statement: number = of.type === "statement"
        ? (numbers ??= new Map(statements.map(({ address }, number) => [addressKey(address), number])))
            .get(addressKey(of.statement)) ?? -1
        : -1;
      add({ of, statement }, () => fillCells(interval, () => Infinity).weights);
    }
  for (
    const list of
    [answers.requirements, answers.supports, answers.clearances]
  )
    for (const { violations } of list)
      for (const miss of violations)
        add(miss, () => miss.cells.weights);

  const score: IMovementScore.IRank[] = [];
  /** Whether both movements miss the same in every rank that was read. */
  let isEven: boolean = against !== undefined;
  for (const rank of [...found.keys()].sort((a, b) => (a < b ? -1 : 1))) {
    const other: IMovementScore.IRank | undefined = isEven ? against![score.length] : undefined;
    if (other !== undefined && other.rank < rank) isEven = false;
    /** The greatest miss with which this movement can still be as good. */
    const most: number = !isEven ? Infinity : other?.rank === rank ? other.misses[0]! : 0;
    const misses: number[] = [];
    for (const cells of found.get(rank)!)
      for (const weight of cells()) {
        // A cell is allowed to miss by its tolerance.
        if (weight <= 1) continue;
        const miss: number = Math.ceil(weight);
        if (miss > most) return [...score, { rank, misses: [miss] }];
        misses.push(miss);
      }
    if (misses.length === 0) continue;
    score.push({ rank, misses: misses.sort((a, b) => (a < b ? 1 : a > b ? -1 : 0)) });
    if (!isEven) continue;
    const order: number = compareScores(score.slice(-1), [other!]);
    if (order > 0) return score;
    isEven = order === 0;
  }
  return score;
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
