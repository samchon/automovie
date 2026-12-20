import type { IStore } from "./IStore";

export function charge(store: IStore, owners: ReadonlyMap<object, number>, delta: 1 | -1): void {
  for (const [owner, size] of owners) {
    const count: number = store.allocations.get(owner) ?? 0;
    if (count === 0) store.bytes += size;
    if (count + delta === 0) {
      store.bytes -= size;
      store.allocations.delete(owner);
    } else store.allocations.set(owner, count + delta);
  }
}
