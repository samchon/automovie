/**
 * Look up declarations by id, preserving the first of equal names. The
 * reader belongs to one preparation. Read only as far as requested, so an
 * early match need not index an entire rig.
 */
export function prepareNamed<T extends { readonly id: string }>(): (
  items: readonly T[] | undefined,
  id: string,
) => T | undefined {
  const lists = new Map<readonly T[], { next: number; readonly named: Map<string, T> }>();
  return (items, id) => {
    if (!items?.length) return undefined;
    if (items.length === 1) return items[0]!.id === id ? items[0] : undefined;
    let list = lists.get(items);
    if (!list) {
      list = { next: 0, named: new Map() };
      lists.set(items, list);
    }
    const known = list.named.get(id);
    if (known) return known;
    while (list.next < items.length) {
      const one = items[list.next++]!;
      const name: string = one.id;
      if (!list.named.has(name)) list.named.set(name, one);
      if (name === id) return one;
    }
    return undefined;
  };
}
