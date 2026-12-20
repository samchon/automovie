import type { IAllocation } from "./IAllocation";
import type { IStore } from "./IStore";

export function charge(store: IStore, owners: ReadonlyMap<object, number>, delta: 1 | -1): void {
  for (const [owner, size] of owners) {
    const allocation: IAllocation | undefined = store.allocations.get(owner);
    if (!allocation) {
      if (delta < 0) throw new Error("Released an unowned allocation");
      store.bytes += size;
      store.allocations.set(owner, { bytes: size, references: 1 });
    } else if ((allocation.references += delta) === 0) {
      store.bytes -= allocation.bytes;
      store.allocations.delete(owner);
    }
  }
}
