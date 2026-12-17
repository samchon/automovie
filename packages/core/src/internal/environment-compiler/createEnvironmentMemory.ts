import type { IEnvironmentMemory } from "./IEnvironmentMemory";

/** An empty memory, for a compiler that has computed nothing yet. */
export function createEnvironmentMemory(): IEnvironmentMemory {
  return {
    scope: "",
    drafts: new Map(),
    runs: new Map(),
    supplied: new WeakMap(),
    numbers: new WeakMap(),
    count: 0,
  };
}
