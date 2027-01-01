import type { IAutoMovieCompilerJobRequest } from "../../session";
import type { IMemory } from "./IMemory";
import type { IStore } from "./IStore";
import { SHARED_STORE } from "./SHARED_STORE";
import { sharedBytes } from "./sharedBytes";

/** Count pinned roots once and use the pre-eviction peak only for the request that set it. */
export function sampleSession(
  trial: IAutoMovieCompilerJobRequest.ITrial | undefined,
  store: IStore,
  memory: (trial?: IAutoMovieCompilerJobRequest.ITrial) => IMemory,
  finishing: boolean = false,
): void {
  if (!trial) return;
  const { retained, peak, inputs, pinned } = memory(trial);
  const roots = inputs + pinned;
  store.trialOwner ??= Object.freeze({});
  store.trialRoots = roots;
  const base = roots + (store.trialWorkspace ?? 0) - sharedBytes(store);
  // On close remove the former shared sample before restoring any bytes
  // still live in a session. Publication transfers in the opposite order.
  if (store.shared?.bytes === 0) trial.sample("retained", 0, store.shared[SHARED_STORE].owner);
  trial.sample("retained", base + retained, store.trialOwner, base + (finishing && !trial.working ? peak : retained));
  if (store.shared?.bytes)
    trial.sample("retained", store.shared.bytes, store.shared[SHARED_STORE].owner);
}
