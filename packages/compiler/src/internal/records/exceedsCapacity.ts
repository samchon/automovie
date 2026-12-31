import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { storageOf } from "./storageOf";

/** Whether the input and answer alone cannot fit, even without other records. */
export function exceedsCapacity(store: IStore, record: IRecord): boolean {
  if (store.bytes <= store.capacity) return false;
  const seen = new Set<object>();
  let available: number = store.capacity;
  for (const roots of [record.owners.answer, record.owners.input])
    for (const [, bytes] of storageOf(store.charges, roots, seen, undefined, store.activeTrial)) {
      if (bytes > available) return true;
      available -= bytes;
    }
  return false;
}
