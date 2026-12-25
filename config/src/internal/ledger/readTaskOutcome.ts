import type { RunnerTask, TestError } from "vitest";

import type { IUnitRow } from "./IUnitRow";
import { heapOf } from "./heapOf.ts";

/** The verdict of an ended task, with the reason why it did not pass. */
export function readTaskOutcome(
  task: RunnerTask,
): Pick<IUnitRow, "state" | "ms" | "reason" | "heap"> {
  const { result, meta }: RunnerTask = task;
  // A waiting test is failed by Vitest's own timer when its limit is over.
  const late: boolean = task.type === "test" &&
    task.timeout > 0 &&
    (result?.duration ??
    0) >= task.timeout;
  const state: IUnitRow["state"] =
    result?.state === "pass"
      ? "passed"
      : result?.state === "fail" && late
        ? "not finished"
        : result?.state === "fail"
          ? "failed"
          : result?.state === "skip" || result?.state === "todo"
            ? "skipped"
            : "not run";
  return {
    state,
    ...(result?.duration === undefined ? {} : { ms: result.duration }),
    ...(result?.errors?.length
      ? { reason: result.errors.map(({ stack, message }: TestError): string => stack ?? message).join("\n") }
      : {}),
    ...heapOf(meta),
  };
}
