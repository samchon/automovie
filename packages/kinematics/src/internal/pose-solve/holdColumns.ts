import type { IPoseRow } from "./IPoseRow";

/**
 * A row that no step may answer with some of the unknowns: its slopes in them are 0, also along a step. The value and
 * its bounds stay, so a miss that only those unknowns could answer is still told.
 *
 * @param held Numbers of the unknowns.
 */
export function holdColumns(row: IPoseRow, held: readonly number[]): IPoseRow {
  if (held.length === 0) return row;
  const clear = (values: Float64Array): Float64Array => {
    const out: Float64Array = values.slice();
    for (const unknown of held) out[unknown] = 0;
    return out;
  };
  const { along } = row;
  return {
    ...row,
    change: clear(row.change),
    along: along === null
      ? null
      : (step: Float64Array): Float64Array | null => {
        const other: Float64Array | null = along(step);
        return other === null ? null : clear(other);
      },
  };
}
