import type { TestModule } from "vitest/node";

import type { IUnitRow } from "./IUnitRow";
import { heapOf } from "./heapOf.ts";
import { relativeFile } from "./relativeFile.ts";
import { translateState } from "./translateState.ts";

/** Write an ended test file as a ledger line. */
export function createModuleRow(module: TestModule): IUnitRow {
  return {
    file: relativeFile(module.project.config.root, module.moduleId),
    state: translateState(module.state()),
    ms: module.diagnostic().duration,
    ...heapOf(module.meta()),
  };
}
