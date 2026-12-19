import { ModelFormCache } from "../model-compiler/ModelFormCache";
import { ModelTable } from "../model-compiler/ModelTable";
import type { IEnvironmentDrafted } from "./IEnvironmentDrafted";
import type { IEnvironmentMemory } from "./IEnvironmentMemory";
import { holdSuppliedEnvironmentModel } from "./holdSuppliedEnvironmentModel";

/** An empty memory, for a compiler that has computed nothing yet. */
export function createEnvironmentMemory(): IEnvironmentMemory {
  return {
    scope: null,
    drafts: new ModelTable<IEnvironmentDrafted>(holdSuppliedEnvironmentModel),
    runs: new Map(),
    forms: new ModelFormCache(),
  };
}
