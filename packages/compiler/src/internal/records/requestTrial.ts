import type { IStore } from "./IStore";

/** Keep a storage request's selection across nested work, including a rebuild after a failed read. */
export function requestTrial(store: IStore): IStore["activeTrial"] {
  return store.activeTrial ?? (store.keptTrial === undefined ? store.trial?.() : store.keptTrial ?? undefined);
}
