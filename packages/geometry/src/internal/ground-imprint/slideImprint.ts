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
 * The passes end. With transfers `t`, a pass lowers the sum of the squared heights by at least `8` times the
 * sum of `t * t`: each transfer goes down a rise of `8 * t` or more, and the changes of the columns give back
 * at most half of the `16` that this takes. A pass in which anything slides therefore takes at least
 * `deviation * deviation / 8` from a sum that has a least value for the kept volume.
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
  onUnsettled?: () => void,
): Set<IImprintColumn> {
  const moved: Set<IImprintColumn> = new Set();
  if (limit === Infinity) return moved;
  while (active.size > 0) {
    const changes: Map<IImprintColumn, number> = new Map();
    for (const column of active) {
      if (held(column)) continue;
      for (const next of neighboursOf(columns, column)) {
        if (held(next)) continue;
        // The other column of an active pair would count it once more.
        if (
          active.has(next) &&
          (next.x < column.x ||
          next.z < column.z)
        )
          continue;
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
    const nextActive: Set<IImprintColumn> = new Set();
    for (const [column, change] of changes) {
      const height: number = column.height + change;
      const free: number = column.free + change;
      if (height === column.height && free === column.free) continue;
      column.height = height;
      column.free = free;
      moved.add(column);
      nextActive.add(column);
    }
    if (nextActive.size === 0 && changes.size > 0) {
      onUnsettled?.();
      break;
    }
    active = nextActive;
  }
  return moved;
}
