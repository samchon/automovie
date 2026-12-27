import { takeStaged } from "../staged-answers/takeStaged";
import type { IPoseMiss } from "./IPoseMiss";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { MET } from "./MET";
import { movePose } from "./movePose";
import { readState } from "./readState";
import { rowError } from "./rowError";
import { stepRanks } from "./stepRanks";
import { visitRows } from "./visitRows";

/**
 * Close in on rows by the shortest steps, which ease nothing on the way.
 *
 * Close to an answer what is left falls by squares. So the steps end when all of these rows are
 * met, or with the first one that does not halve what they miss.
 *
 * @param gives Tells the rows, by their name and the place of their rank, that only keep what
 *   the pose has.
 * @param radius Greatest change, as a part of the longest step of each unknown.
 * @param limit Greatest number of steps.
 */
export function closeIn(
  problem: IPoseProblem,
  start: IPoseState,
  gives: (key: string, rank: number) => boolean,
  radius: number,
  limit: number,
  spared?: ReadonlyMap<number, readonly number[]>,
): IClosedIn {
  /** Greatest error among the rows that are asked. */
  const straying = (state: IPoseState): number => {
    let most: number = 0;
    visitRows(state, (row: IPoseRow, key: string, rank: number): void => {
      if (!gives(key, rank)) most = Math.max(most, Math.abs(rowError(row)));
    });
    return most;
  };

  let state: IPoseState = start;
  let rounds: number = 0;
  let strays: number = straying(start);
  let promised: readonly IPoseMiss[] | null = null;
  while (strays > MET && rounds < limit) {
    ++rounds;
    const kept: Set<IPoseRow> = new Set();
    visitRows(state, (row: IPoseRow, key: string, rank: number): void => {
      if (gives(key, rank)) kept.add(row);
    });
    const asked = takeStaged(
      stepRanks(problem, state, radius, (row) => kept.has(row)),
      problem.findings,
    );
    if (asked === null) break;
    promised ??= asked.promised;
    const next: IPoseState = readState(
      problem,
      movePose(problem, state.pose, asked.step),
      spared,
      true,
    );
    const left: number = straying(next);
    if (left >= strays) break;
    state = next;
    if (left > strays / 2) break;
    strays = left;
  }
  return { state, rounds, promised };
}

/** Where the steps led. */
interface IClosedIn {
  /** The last pose that missed less than the one before. */
  readonly state: IPoseState;

  /** Steps that were asked. */
  readonly rounds: number;

  /** What each rank would miss after the first step by the slopes of the start, or `null` without a step. */
  readonly promised: readonly IPoseMiss[] | null;
}
