import type { TestCase } from "vitest/node";

import type { IUnitRow } from "./IUnitRow";
import { heapOf } from "./heapOf.ts";
import { readUnitOutcome } from "./readUnitOutcome.ts";
import { relativeFile } from "./relativeFile.ts";
import { translateState } from "./translateState.ts";

/** Write an ended or pending test as a ledger line. */
export function createTestRow(test: TestCase): IUnitRow {
  const { state, errors }: ReturnType<TestCase["result"]> = test.result();
  const meta = test.meta();
  const { unitAttempt } = meta as { unitAttempt?: IUnitRow["reporter"] };
  return {
    file: relativeFile(test.project.config.root, test.module.moduleId),
    ...(unitAttempt && { reporter: unitAttempt }),
    id: test.id,
    test: test.fullName,
    ...readUnitOutcome(
      translateState(state),
      state === "failed" ? errors : undefined,
      test.diagnostic()?.duration,
      test.options.timeout ?? 0,
    ),
    ...heapOf(meta),
  };
}
