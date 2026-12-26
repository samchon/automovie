import type { IRankedState } from "./IRankedState";
import { RANKED_LIMITS } from "./RANKED_LIMITS";
import { materializeRow } from "./materializeRow";

/** Put a row to its bound, behind all that are there. */
export function enterRow(
  state: IRankedState,
  row: number,
  multiplier: number,
  softness: number = RANKED_LIMITS.softness,
): void {
  const entries: Float64Array = materializeRow(state, row);
  state.factor.addRow(
    entries.subarray(state.settled),
    state.soft[row] ? softness : 0,
    state.rowFirst[row]! - state.settled,
    state.rowLast[row]! - state.settled,
  );
  state.active.push(row);
  state.multipliers.push(multiplier);
  state.status[row] = 1;
}
