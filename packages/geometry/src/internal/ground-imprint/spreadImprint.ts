import type { IImprintColumn } from "./IImprintColumn";
import type { ImprintColumns } from "./ImprintColumns";
import { neighboursOf } from "./neighboursOf";

/**
 * Move the material that a press displaced out of its print, each share to the
 * nearest columns outside, equally among columns that are equally near.
 *
 * @reference R. W. Sumner, J. F. O'Brien, J. K. Hodgins, "Animating Sand, Mud, and
 *   Snow", Computer Graphics Forum 18(1), 1999, section 3.2.
 * @param pressed Columns that the body touches, with the height each gives away.
 * @returns The columns outside that received some.
 */
export function spreadImprint(
  columns: ImprintColumns,
  pressed: ReadonlyMap<IImprintColumn, number>,
): Set<IImprintColumn> {
  // Breadth-first distances from the outside give the reverse order of routing:
  // what an inner column passes on is complete before the next one passes it.
  const distance: Map<IImprintColumn, number> = new Map();
  const order: IImprintColumn[] = [];
  for (const column of pressed.keys())
    if (
      neighboursOf(columns, column).some(
        (next: IImprintColumn): boolean => !pressed.has(next),
      )
    ) {
      distance.set(column, 1);
      order.push(column);
    }
  for (const column of order)
    for (const next of neighboursOf(columns, column))
      if (pressed.has(next) && !distance.has(next)) {
        distance.set(next, distance.get(column)! + 1);
        order.push(next);
      }
  const carried: Map<IImprintColumn, number> = new Map(pressed);
  const raised: Set<IImprintColumn> = new Set();
  for (const column of order.reverse()) {
    const amount: number = carried.get(column)!;
    if (amount === 0) continue;
    const nearer: IImprintColumn[] = neighboursOf(columns, column).filter(
      (next: IImprintColumn): boolean =>
        (distance.get(next) ?? 0) < distance.get(column)!,
    );
    const share: number = amount / nearer.length;
    for (const next of nearer)
      if (distance.has(next)) carried.set(next, carried.get(next)! + share);
      else {
        next.height += share;
        next.free += share;
        raised.add(next);
      }
  }
  return raised;
}
