import type { TestCase } from "vitest/node";

import type { IUnitRow } from "./IUnitRow";
import { heapOf } from "./heapOf.ts";
import { relativeFile } from "./relativeFile.ts";
import { translateState } from "./translateState.ts";

/** Write an ended or pending test as a ledger line. */
export function createTestRow(test: TestCase): IUnitRow {
  const ms: number | undefined = test.diagnostic()?.duration;
  const state: IUnitRow["state"] = translateState(test.result().state);
  // A waiting test is failed by Vitest's own timer when its limit is over.
  const late: boolean = (test.options.timeout ??
    0) > 0 &&
    (ms ??
    0) >= test.options.timeout!;
  return {
    file: relativeFile(test.project.config.root, test.module.moduleId),
    id: test.id,
    test: test.fullName,
    state: state === "failed" && late ? "not finished" : state,
    ...(ms === undefined ? {} : { ms }),
    ...heapOf(test.meta()),
  };
}
