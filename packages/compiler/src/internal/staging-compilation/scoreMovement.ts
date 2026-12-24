import type { AutoMovieStagingRank, IAutoMovieResolvedStaging } from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { IMovementScore } from "./IMovementScore";
import { SUPPORT_RANK } from "./SUPPORT_RANK";
import { needsTime } from "./needsTime";

type IMiss = AutoMovieKinematicsBaseChecking.IMiss;

/** Cells of time in a second. They count from second 0 and follow no knot of a movement. */
const CELLS: number = 60;

/** Rank of the distance between two bodies that no statement asks for. */
const CLEARANCE_RANK: AutoMovieStagingRank = 200;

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
 */
export function scoreMovement(
  { statements }: Pick<IAutoMovieResolvedStaging, "statements">,
  { answers }: Pick<AutoMovieKinematicsBaseChecking.IChecked, "answers">,
): IMovementScore {
  const found: Map<AutoMovieStagingRank, number[]> = new Map();
  for (const list of [answers.requirements, answers.supports])
    for (const { violations } of list)
      for (const miss of violations) {
        const rank: AutoMovieStagingRank | null = rankOf(statements, miss);
        // A knot is allowed to miss by its tolerance.
        if (rank === null || !(miss.weight > 1)) continue;
        const misses: number[] = found.get(rank) ?? [];
        found.set(rank, misses);
        for (let cell: number = 0; cell < cellsOf(miss); ++cell) misses.push(Math.ceil(miss.weight));
      }
  return Array.from(found, ([rank, misses]): IMovementScore.IRank => ({ rank, misses: misses.sort((a, b) => (a < b ? 1 : a > b ? -1 : 0)) })).sort(
    (a, b) => (a.rank < b.rank ? -1 : 1),
  );
}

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
  if (needsTime({ of })) return Infinity;
  if (of.field === "support") return SUPPORT_RANK;
  return of.field === "clearance" ? CLEARANCE_RANK : -Infinity;
}

/**
 * Number of cells that a miss touches. One second alone lies in one cell.
 *
 * @todo Read the greatest miss of each cell once the check hands it out. Until then the greatest
 * one of the interval stands in all of its cells.
 */
function cellsOf({ interval: { start, end } }: IMiss): number {
  return Math.max(1, Math.ceil(end * CELLS) - Math.floor(start * CELLS));
}
