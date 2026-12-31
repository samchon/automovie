import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { prepareBalance } from "./prepareBalance";

/**
 * Tell which rows let their value go although another rate could still keep it.
 *
 * A row that gives way has no slope to hold its value with. Only rows of its rank and of the stronger ones count against
 * it, and a row that repeats others takes no freedom of its own. Where these leave none, no rate could serve it.
 *
 * @param rows All rows that hold the rates, the strongest rank first.
 */
export function listYields(
  rows: readonly IHolding[],
  weights: Float64Array,
  free: Uint8Array,
  work?: IAutoMovieWorkObserver,
): readonly number[] {
  if (!rows.some(({ gives }) => gives)) return [];
  const firm: readonly IHolding[] = rows.filter(({ gives }) => !gives);
  const { repeats } = prepareBalance(
    firm.map(({ change }) => change),
    weights,
    free,
    undefined,
    work,
  );
  const freedoms: number = free.reduce(
    (sum: number, one: number): number => sum + one,
    0,
  );
  const ranks: number[] = [];
  let ordered: boolean = true;
  for (let index: number = 0; index < firm.length; ++index) {
    if (repeats[index] !== 0) continue;
    const rank: number = firm[index]!.rank;
    if (ranks.length > 0 && rank < ranks[ranks.length - 1]!) ordered = false;
    ranks.push(rank);
  }
  if (!ordered) ranks.sort((a: number, b: number): number => a - b);
  const countAtMost = (limit: number): number => {
    let low: number = 0;
    let high: number = ranks.length;
    while (low < high) {
      const middle: number = (low + high) >>> 1;
      if (ranks[middle]! <= limit) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  const found: number[] = [];
  for (const row of rows)
    if (row.gives && countAtMost(row.rank) < freedoms) found.push(row.statement);
  return found;
}

/** One row over the rates of the unknowns. */
interface IHolding {
  readonly change: Float64Array;

  /** Its rank, less for a stronger one. */
  readonly rank: number;

  /** Whether no slope moves its value. */
  readonly gives: boolean;

  /** The number of its statement. */
  readonly statement: number;
}
