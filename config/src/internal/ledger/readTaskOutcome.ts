import type { RunnerTask, TestError } from "vitest";

import type { IUnitRow } from "./IUnitRow";
import { heapOf } from "./heapOf.ts";

/** The verdict of an ended task, with the reason of a failure. */
export function readTaskOutcome({ result, meta }: RunnerTask): Pick<IUnitRow, "state" | "ms" | "reason" | "heap"> {
  const state: IUnitRow["state"] =
    result?.state === "pass" ? "passed"
    : result?.state === "fail" ? "failed"
    : result?.state === "skip" || result?.state === "todo" ? "skipped"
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
