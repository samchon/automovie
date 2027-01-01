import type { IStore } from "./IStore";
import { SHARED_STORE } from "./SHARED_STORE";
import { sampleWorking } from "./sampleWorking";

/** Acquire or release a reference to storage used by a lazy encoding. */
export function chargeMetadata(store: IStore, owner: object, bytes?: number): void {
  const held = store.charges.get(owner);
  const shared = store.trialShared?.bytes;
  const previous = store.bytes;
  if (bytes === undefined) {
    if (held && --held.references === 0) {
      store.charges.delete(owner);
      if (store.trialShared && store.shared)
        store.trialShared.bytes -= Math.min(held.bytes, store.shared[SHARED_STORE].sizeOf(owner));
      store.bytes -= held.bytes;
    }
  } else if (held) ++held.references;
  else {
    store.charges.set(owner, { bytes, references: 1 });
    if (store.trialShared && store.shared)
      store.trialShared.bytes += Math.min(bytes, store.shared[SHARED_STORE].sizeOf(owner));
    store.bytes += bytes;
    store.peak = Math.max(store.peak, store.bytes);
  }
  try {
    if (store.activeTrial) sampleWorking(store);
  } catch (error) {
    // A failed acquisition has no owner to drop it later.
    if (bytes !== undefined) {
      if (held) --held.references;
      else store.charges.delete(owner);
      store.bytes = previous;
      if (store.trialShared && shared !== undefined) store.trialShared.bytes = shared;
    }
    throw error;
  }
}
