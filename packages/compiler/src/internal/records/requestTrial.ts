import type { IStore } from "./IStore";

/** Keep a storage request's selection across nested work, including a rebuild after a failed read. */
export function requestTrial(store: IStore): IStore["activeTrial"] {
  if (store.activeTrial) return store.activeTrial;
  if (store.keptTrial !== undefined) return store.keptTrial ?? undefined;
  if (!store.trial) return undefined;
  const trace = store.traces.at(-1);
  return trace ? trace.trial : store.trial();
}
