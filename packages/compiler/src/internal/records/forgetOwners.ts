import type { IStore } from "./IStore";
import { chargeMetadata } from "./chargeMetadata";

/** A change of graph, pin set or address order ends all proofs together. */
export function forgetOwners(store: IStore): void {
  if (!store.ownerIndex) return;
  chargeMetadata(store, store.ownerIndex);
  delete store.ownerIndex;
}
