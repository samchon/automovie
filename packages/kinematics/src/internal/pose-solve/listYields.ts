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
): readonly number[] {
  if (!rows.some(({ gives }) => gives)) return [];
  const firm: readonly IHolding[] = rows.filter(({ gives }) => !gives);
  const { repeats } = prepareBalance(
    firm.map(({ change }) => change),
    weights,
    free,
  );
  const freedoms: number = free.reduce(
    (sum: number, one: number): number => sum + one,
    0,
  );
  return rows.flatMap(({ gives, rank, statement }) =>
    (gives && firm.filter((one, index) => repeats[index] === 0 && one.rank <= rank).length < freedoms ? [statement] : []));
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
