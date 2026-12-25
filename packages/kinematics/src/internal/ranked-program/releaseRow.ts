import type { IRankedState } from "./IRankedState";
import { RANKED_LIMITS } from "./RANKED_LIMITS";

/**
 * Go toward other multipliers until the first of a wrong sign reaches 0, and
 * free that row.
 *
 * @param toward The multipliers to go to, or a direction without an end.
 * @param endless Whether `toward` is such a direction.
 * @returns Whether a row stood in the way.
 * @reference darnstrom/daqp 23adf78c95d9 `src/auxiliary.c`
 * `daqp_remove_blocking` (MIT). Rows that are held are passed over.
 */
export function releaseRow(
  state: IRankedState,
  toward: Float64Array,
  endless: boolean,
): boolean {
  const { active, multipliers, held, side } = state;
  const zero: number = endless ? RANKED_LIMITS.width : RANKED_LIMITS.sign;
  let least: number = Infinity;
  let blocking: number = -1;
  for (let position: number = 0; position < toward.length; ++position) {
    const row: number = active[position]!;
    if (held[row]) continue;
    const goal: number = side[row]! * toward[position]!;
    if (goal >= -zero) continue;
    const from: number = side[row]! * multipliers[position]!;
    const part: number = -from / (endless ? goal : goal - from);
    if (part < least) {
      least = part;
      blocking = position;
    }
  }
  if (blocking < 0) return false;
  for (let position: number = 0; position < toward.length; ++position) {
    const step: number = endless
      ? toward[position]!
      : toward[position]! - multipliers[position]!;
    multipliers[position] = multipliers[position]! + least * step;
  }
  state.status[active[blocking]!] = 0;
  state.factor.removeRow(blocking);
  active.splice(blocking, 1);
  multipliers.splice(blocking, 1);
  ++state.changes;
  return true;
}
