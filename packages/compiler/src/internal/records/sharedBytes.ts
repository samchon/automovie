import type { IStore } from "./IStore";
import { SHARED_STORE } from "./SHARED_STORE";

/**
 * Count the intersection with one caller-owned store. Local writes update
 * it directly. Another session can only append entries or close the store.
 */
export function sharedBytes(store: IStore): number {
  const shared = store.shared;
  if (!shared) return 0;
  if (store.trialShared?.entries === shared.size) return store.trialShared.bytes;
  let bytes = 0;
  if (shared.size) {
    const { sizeOf } = shared[SHARED_STORE];
    for (const [owner, charge] of store.charges)
      bytes += Math.min(charge.bytes, sizeOf(owner));
  }
  store.trialShared = { entries: shared.size, bytes };
  return bytes;
}
