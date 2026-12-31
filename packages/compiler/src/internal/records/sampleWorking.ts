import type { IStore } from "./IStore";
import { sharedBytes } from "./sharedBytes";

/** Observe the current owners before a scratch allocation, replacement or eviction can hide their overlap. */
export function sampleWorking(store: IStore): void {
  if (store.trialOwner)
    store.activeTrial?.working?.(store.trialOwner,
      (store.trialRoots ?? 0) + store.bytes + (store.trialWorkspace ?? 0) - sharedBytes(store));
}
