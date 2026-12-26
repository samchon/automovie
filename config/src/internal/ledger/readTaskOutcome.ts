import type { RunnerTask } from "vitest";

import type { IUnitRow } from "./IUnitRow";
import { heapOf } from "./heapOf.ts";
import { readUnitOutcome } from "./readUnitOutcome.ts";

/** The verdict of an ended task, with the reason why it did not pass. */
export function readTaskOutcome(
  task: RunnerTask,
): Pick<IUnitRow, "state" | "ms" | "reason" | "heap"> {
  const { result, meta }: RunnerTask = task;
  const state: IUnitRow["state"] =
    result?.state === "pass"
      ? "passed"
      : result?.state === "fail"
        ? "failed"
        : result?.state === "skip" || result?.state === "todo"
          ? "skipped"
          : "not run";
  return {
    ...readUnitOutcome(
      state,
      result?.errors,
      result?.duration,
      task.type === "test" ? task.timeout : undefined,
    ),
    ...heapOf(meta),
  };
}
