import type { IAutoMovieCompilerJobRequest } from "../../session";
import type { IMemory } from "./IMemory";
import type { IStore } from "./IStore";

/** Count pinned roots once and use the pre-eviction peak only for the request that set it. */
export function sampleSession(
  trial: IAutoMovieCompilerJobRequest.ITrial | undefined,
  store: IStore,
  memory: () => IMemory,
  finishing: boolean = false,
): void {
  if (!trial) return;
  const { retained, peak, inputs, pinned } = memory();
  const roots = inputs + pinned;
  store.trialOwner ??= Object.freeze({});
  store.trialRoots = roots;
  const base = roots + (store.trialWorkspace ?? 0);
  trial.sample("retained", base + retained, store.trialOwner, base + (finishing && !trial.working ? peak : retained));
}
