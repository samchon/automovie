import type {
  IAutoMovieQuantity,
  IAutoMovieStagingOpponent,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { isWished } from "./isWished";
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
 * @param stopped Why the search ended. Only where it settled is a miss the nearest that there is.
 */
export function answerPose(
  problem: IPoseProblem,
  state: IPoseState,
  stopped: AutoMovieKinematicsPoseSolve.ISolved["stopped"],
): readonly AutoMovieKinematicsPoseSolve.IAnswer[] {
  const { ranks, findings } = problem;
  const asked: readonly (readonly IPoseRow[])[] = state.rows.map((rows) =>
    rows.filter(({ implied }) => implied !== true),
  );
  const wishes = asked.flatMap(
    (rows: readonly IPoseRow[], rank: number) =>
      (isWished(ranks[rank]!)
        ? rows.map((row: IPoseRow) => ({
            row,
            error: Math.abs(rowError(row)),
          }))
        : []),
  );
  const proven = wishes.some(({ error }) => error > 1)
    ? proveMisses(problem, state)
    : [];

  const byRow = new Map(
    proven.flatMap((proof) => proof.rows.map((row) => [row, proof] as const)),
  );

  /** What one wish is: a statement, a pair of solids or a common mass. */
  const nameOf = ({ statement, pair, limit }: IPoseRow): string => [statement, pair, statement < 0 && pair < 0 ? limit?.body : ""].join(
    "/",
  );
  const prunedByRank: Map<number, IPoseState.IPrunedPair[]> | null =
    state.pruned !== undefined && state.pruned.length > 0 ? new Map() : null;
  if (prunedByRank !== null && state.pruned !== undefined) {
    for (const one of state.pruned) {
      const rankIndex: number = ranks.findIndex(
        (r) => r.phase === 1 && r.rank === one.rank,
      );
      if (rankIndex < 0) continue;
      let bucket: IPoseState.IPrunedPair[] | undefined = prunedByRank.get(
        rankIndex,
      );
      if (bucket === undefined) {
        bucket = [];
        prunedByRank.set(rankIndex, bucket);
      }
      bucket.push(one);
    }
  }
  const answers: AutoMovieKinematicsPoseSolve.IAnswer[] = [];
  const emitPruned = ({ statement, pair }: IPoseState.IPrunedPair): void => {
    answers.push({
      statement,
      pair,
      part: null,
      outcome: { type: "met", remains: { value: 0, unit: "m" }, by: "samples" },
    });
  };
  let wishCursor: number = 0;
  for (let rank: number = 0; rank < state.rows.length; ++rank) {
    if (!isWished(ranks[rank]!)) continue;
    const prunedList: readonly IPoseState.IPrunedPair[] | undefined =
      prunedByRank?.get(rank);
    let prunedCursor: number = 0;
    let groups: Map<string, { rows: IPoseRow[]; against?: readonly IAutoMovieStagingOpponent[] }> | undefined;
    const rankCount: number = asked[rank]!.length;
    for (let i: number = 0; i < rankCount; ++i) {
      const { row, error } = wishes[wishCursor++]!;
      const { statement, pair, part, tolerance, unit } = row;
      if (prunedList !== undefined && prunedCursor < prunedList.length) {
        if (statement >= 0 && pair >= 0) {
          while (
            prunedCursor < prunedList.length &&
            (prunedList[prunedCursor]!.statement < statement ||
              (prunedList[prunedCursor]!.statement === statement &&
                prunedList[prunedCursor]!.pair < pair))
          ) {
            emitPruned(prunedList[prunedCursor++]!);
          }
        } else if (statement < 0) {
          while (prunedCursor < prunedList.length) {
            emitPruned(prunedList[prunedCursor++]!);
          }
        }
      }
      const remains: IAutoMovieQuantity = { value: error * tolerance, unit };
      const add = (
        outcome: AutoMovieKinematicsPoseSolve.IAnswer["outcome"],
      ): void => {
        answers.push({
          statement,
          pair,
          part,
          outcome,
          ...(outcome.type === "impossible" && byRow.get(row)!.rows.length > 1 && { together: true as const }),
        });
      };
      if (error <= 1) {
        add({ type: "met", remains, by: "samples" });
        continue;
      }
      const proof = byRow.get(row);
      if (proof !== undefined) {
        add({
          type: "impossible",
          remains: proof.remains,
          against: proof.against,
          reason: proof.reason,
        });
        continue;
      }
      if (stopped !== "settled") {
        add(stopped === "rounds"
          ? {
              type: "undecided",
              reason: "The rounds were used up while a further step could still improve a wish.",
              termination: "exhausted",
            }
          : {
              type: "undecided",
              reason: "By the slopes of this pose a wish could still be improved, but no step did it.",
              termination: "stalled",
            });
        continue;
      }
      // Only a settled miss needs its peers. Each group belongs to this
      // rank alone and keeps the original order of all its components.
      if (!groups) {
        groups = new Map();
        for (const one of asked[rank]!) {
          const name = nameOf(one);
          const known = groups.get(name);
          if (known) known.rows.push(one);
          else groups.set(name, { rows: [one] });
        }
      }
      const group = groups.get(nameOf(row))!;
      group.against ??= takeStaged(opposeWish(problem, state, rank, group.rows), findings) ?? [];
      add({ type: "nearest", remains, against: group.against });
    }
    if (prunedList !== undefined) {
      while (prunedCursor < prunedList.length) {
        emitPruned(prunedList[prunedCursor++]!);
      }
    }
  }
  return answers;
}
