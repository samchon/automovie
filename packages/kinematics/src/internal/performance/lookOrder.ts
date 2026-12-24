import type { IHumanAction } from "../human-action/IHumanAction";

/** Bind observed performers before their observers. Keep the public order
 * independent of this traversal and reject feedback before sampling poses. */
export function lookOrder(
  index: ReadonlyMap<string, number>,
  actions: readonly IHumanAction[],
): number[] | undefined {
  const observers = new Map<number, number[]>();
  const remaining = new Array<number>(index.size).fill(0);
  function observe(performer: string, id: string | undefined) {
    if (!id || id === performer) return;
    const source = index.get(id), observer = index.get(performer);
    if (source === undefined || observer === undefined) return;
    const list = observers.get(source);
    if (list) list.push(observer);
    else observers.set(source, [observer]);
    remaining[observer]!++;
  }
  for (const { row, parts } of actions) for (const part of parts) {
    if (part.type === "lookAt" && part.props.target.type === "site")
      observe(row.performer, part.props.target.entity);
    if (part.type === "support") for (
      const { target } of
      part.props.contacts ??
      []
    )
      if (target && "type" in target && target.type === "seat")
        observe(row.performer, target.seat.carrier);
  }
  const order: number[] = [];
  for (const i of index.values()) if (!remaining[i]) order.push(i);
  for (const i of order) {
    const list = observers.get(i);
    if (list)
      for (const next of list) if (--remaining[next]! === 0) order.push(next);
  }
  return order.length === index.size ? order : undefined;
}
