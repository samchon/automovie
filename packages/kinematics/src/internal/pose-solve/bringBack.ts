import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { MET } from "./MET";
import { closeIn } from "./closeIn";
import { isMet } from "./isMet";
import { rowError } from "./rowError";
import { visitRows } from "./visitRows";

/**
 * Bring back what a step has taken from rows that the pose before it met.
 *
 * A row bends where the step goes straight. So a step for one row leaves the others, and the
 * trial looks worse although the way is right. The rows of the stronger ranks are brought back.
 * Rows of the open rank may give way to each other, so those of them that were met are brought
 * back only where the rank as a whole does not miss less than before. All other rows keep what
 * the trial has gained. Nothing is brought back when they have gained nothing.
 *
 * While a step promises every wish, a row that is not yet close still has its way to go and
 * counts as open. Where a step cannot promise that, the wishes may disagree, and an open row
 * could be pulled out of its tolerance by a weaker one. There each row within its tolerance
 * counts as met.
 *
 * @param before The pose that the step should improve.
 * @param trial The pose that it led to.
 * @param agrees Whether the step promised to meet every wish.
 * @param radius Greatest change, as a part of the longest step of each unknown.
 * @param limit Greatest number of steps back.
 * @reference [Nocedal and Wright 2006](https://doi.org/10.1007/978-0-387-40065-5): second-order correction against the Maratos effect.
 */
export function bringBack(
  problem: IPoseProblem,
  before: IPoseState,
  trial: IPoseState,
  agrees: boolean,
  radius: number,
  limit: number,
  spared?: ReadonlyMap<number, readonly number[]>,
): { readonly state: IPoseState; readonly rounds: number } {
  const holds = (miss: number): boolean => (agrees ? miss <= MET : isMet(miss));
  const open: number = before.misses.findIndex(({ most }) => !holds(most));
  const last: number = open < 0 ? before.rows.length - 1 : open;
  const trades: boolean = open >= 0 &&
    trial.misses[open]!.sum < before.misses[open]!.sum;
  const missed: Set<string> = new Set();
  visitRows(before, (row: IPoseRow, key: string): void => {
    if (!holds(Math.abs(rowError(row)))) missed.add(key);
  });
  /** What the missed rows of the open rank miss. */
  const wanting = (state: IPoseState): number => {
    let sum: number = 0;
    visitRows(state, (row: IPoseRow, key: string, rank: number): void => {
      if (rank === open && missed.has(key))
        sum += row.weight * rowError(row) * rowError(row);
    });
    return sum;
  };
  const gains: boolean = open < 0
    ? trial.ease.cost < before.ease.cost
    : trades || wanting(trial) < wanting(before);
  return gains
    ? closeIn(
        problem,
        trial,
        (key, rank) => rank > last || (rank === open && trades) || missed.has(key),
        radius,
        limit,
        spared,
      )
    : { state: trial, rounds: 0 };
}
