import type { TestCase } from "vitest/node";

import type { IUnitRow } from "./IUnitRow";
import { heapOf } from "./heapOf.ts";
import { relativeFile } from "./relativeFile.ts";
import { translateState } from "./translateState.ts";

/** Write an ended or pending test as a ledger line. */
export function createTestRow(test: TestCase): IUnitRow {
  const ms: number | undefined = test.diagnostic()?.duration;
  return {
    file: relativeFile(test.project.config.root, test.module.moduleId),
    id: test.id,
    test: test.fullName,
    state: translateState(test.result().state),
    ...(ms === undefined ? {} : { ms }),
    ...heapOf(test.meta()),
  };
}
