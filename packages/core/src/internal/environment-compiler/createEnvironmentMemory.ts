import { ModelFormCache } from "../model-compiler/ModelFormCache";
import type { IEnvironmentMemory } from "./IEnvironmentMemory";
import { createEnvironmentTable } from "./createEnvironmentTable";

/** An empty memory, for a compiler that has computed nothing yet. */
export function createEnvironmentMemory(): IEnvironmentMemory {
  return {
    scope: null,
    drafts: createEnvironmentTable(),
    runs: new Map(),
    forms: new ModelFormCache(),
  };
}
