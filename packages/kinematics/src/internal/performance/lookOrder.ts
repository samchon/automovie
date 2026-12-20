import type { IHumanAction } from "../human-action/IHumanAction";

/** Bind observed performers before their observers. Keep the public order
 * independent of this traversal and reject feedback before sampling poses. */
export function lookOrder(
  index: ReadonlyMap<string, number>,
  actions: readonly IHumanAction[],
): number[] | undefined {
  const observers = new Map<number, number[]>();
  const remaining = new Array<number>(index.size).fill(0);
  for (const { row, parts } of actions) for (const part of parts) {
    if (part.type !== "lookAt" || part.props.target.type !== "site") continue;
    const id = part.props.target.entity;
    if (!id || id === row.performer) continue;
    const source = index.get(id), observer = index.get(row.performer);
    if (source === undefined || observer === undefined) continue;
    const list = observers.get(source);
    if (list) list.push(observer);
    else observers.set(source, [observer]);
    remaining[observer]!++;
  }
  const order: number[] = [];
  for (const i of index.values()) if (!remaining[i]) order.push(i);
  for (const i of order) {
    const list = observers.get(i);
    if (list) for (const next of list) if (--remaining[next]! === 0) order.push(next);
  }
  return order.length === index.size ? order : undefined;
}
