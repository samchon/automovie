import type { IImprintColumn } from "./IImprintColumn";
import type { ImprintColumns } from "./ImprintColumns";
import { neighboursOf } from "./neighboursOf";

/**
 * Let material slide until no column stands more than `limit` and `deviation`
 * above a neighbour. Ground that stood steeper before keeps its own steepness, and
 * nothing slides into or out of a column on which a body still presses.
 *
 * Every pass moves an eighth of each excess, so a column with four neighbours gives
 * away half its excess at the most and cannot fall below them. What leaves one column
 * enters another, so the volume is kept.
 *
 * @param active Columns that changed since the ground last stood.
 * @returns Every column that moved.
 */
export function slideImprint(
  columns: ImprintColumns,
  active: ReadonlySet<IImprintColumn>,
  held: (column: IImprintColumn) => boolean,
  limit: number,
  deviation: number,
): Set<IImprintColumn> {
  const moved: Set<IImprintColumn> = new Set();
  if (limit === Infinity) return moved;
  while (active.size > 0) {
    const changes: Map<IImprintColumn, number> = new Map();
    for (const column of active) {
      if (held(column)) continue;
      for (const next of neighboursOf(columns, column)) {
        // The other column of an active pair would count it once more.
        if (
          active.has(next) &&
          !held(next) &&
          (next.x < column.x ||
          next.z < column.z)
        )
          continue;
        if (held(next)) continue;
        const rise: number = column.height - next.height;
        const way: number = Math.sign(rise);
        const excess: number =
          Math.abs(rise) - Math.max(limit, way * (column.ground - next.ground));
        if (excess <= deviation) continue;
        const transfer: number = (way * excess) / 8;
        changes.set(column, (changes.get(column) ?? 0) - transfer);
        changes.set(next, (changes.get(next) ?? 0) + transfer);
      }
    }
    for (const [column, change] of changes) {
      column.height += change;
      column.free += change;
      moved.add(column);
    }
    active = new Set(changes.keys());
  }
  return moved;
}
