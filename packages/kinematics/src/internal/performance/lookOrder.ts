import type { IHumanAction } from "../human-action/IHumanAction";

/**
 * Order the performers so that each one follows those that it looks at or sits on.
 *
 * The public order stays independent of this one.
 *
 * @returns The places of the performers that can be bound one after the other, and
 *   the names of those that wait for each other, or for one that does.
 */
export function lookOrder(
  index: ReadonlyMap<string, number>,
  actions: readonly IHumanAction[],
): { readonly order: readonly number[]; readonly cyclic: readonly string[] } {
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
    if (part.type === "support") for (const { target } of part.props.contacts ?? [])
      if (target && "type" in target && target.type === "seat") observe(row.performer, target.seat.carrier);
  }
  const order: number[] = [];
  for (const i of index.values()) if (!remaining[i]) order.push(i);
  for (const i of order) {
    const list = observers.get(i);
    if (list) for (const next of list) if (--remaining[next]! === 0) order.push(next);
  }
  return { order, cyclic: [...index].flatMap(([id, i]) => remaining[i]! > 0 ? [id] : []) };
}
