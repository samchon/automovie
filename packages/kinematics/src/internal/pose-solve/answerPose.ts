import type { IAutoMovieQuantity, IAutoMovieStagingOpponent, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { opposeWish } from "./opposeWish";
import { proveMisses } from "./proveMisses";
import { rowError } from "./rowError";

/**
 * Tell of each wish what the finished pose lacks of it.
 *
 * The rows are those that were read on the returned pose, so an answer speaks of what is
 * returned. A miss is `impossible` with a proof, `nearest` with what stands against it, and
 * `undecided` when the search was not at its end. What a rig keeps by itself, the side to
 * which a chain bends and the way of a mass inside its support are no wishes and get no
 * answer.
 *
 * @param settled Whether no further step improves any wish.
 */
export function answerPose(problem: IPoseProblem, state: IPoseState, settled: boolean): IAutoMovieStagingResult<readonly AutoMovieKinematicsPoseSolve.IAnswer[]> {
  const { ranks } = problem;
  const wishes = state.rows.flatMap((rows: readonly IPoseRow[], rank: number) => {
    const { phase } = ranks[rank]!;
    return phase === 1 || phase === 2 ? rows.map((row: IPoseRow) => ({ row, rank, error: Math.abs(rowError(row)) })) : [];
  });
  const missed: boolean = wishes.some(({ error }) => error > 1);
  const proven = missed ? proveMisses(problem, state) : null;
  if (proven !== null && !proven.success) return proven;

  /** What one wish is: a statement, a pair of solids or a common mass. */
  const nameOf = ({ statement, pair, limit }: IPoseRow): string => [statement, pair, statement < 0 && pair < 0 ? limit?.body : ""].join("/");
  const opposed: Map<string, readonly IAutoMovieStagingOpponent[]> = new Map();
  const answers: AutoMovieKinematicsPoseSolve.IAnswer[] = [];
  for (const { row, rank, error } of wishes) {
    const { statement, pair, part, tolerance, unit } = row;
    const remains: IAutoMovieQuantity = { value: error * tolerance, unit };
    const add = (outcome: AutoMovieKinematicsPoseSolve.IAnswer["outcome"]): void => {
      answers.push({ statement, pair, part, outcome });
    };
    if (error <= 1) {
      add({ type: "met", remains, by: "samples" });
      continue;
    }
    const proof = pair < 0 && statement >= 0 ? proven?.value.find((one) => one.statement === statement && one.parts.includes(part)) : undefined;
    if (proof !== undefined) {
      add({ type: "impossible", remains: proof.remains, against: proof.against, reason: proof.reason });
      continue;
    }
    if (!settled) {
      add({ type: "undecided", reason: "The rounds were used up while a further step could still improve a wish.", termination: "exhausted" });
      continue;
    }
    const name: string = `${rank}/${nameOf(row)}`;
    if (!opposed.has(name)) {
      const against = opposeWish(problem, state, rank, wishes.filter((one) => one.rank === rank && nameOf(one.row) === nameOf(row)).map((one) => one.row));
      if (!against.success) return against;
      opposed.set(name, against.value);
    }
    add({ type: "nearest", remains, against: opposed.get(name)! });
  }
  return { success: true, value: answers };
}
