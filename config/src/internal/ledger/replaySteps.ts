import { deserialize, serialize } from "node:v8";
import type { RunnerTestCase } from "vitest";

import type { IUnitStep } from "./IUnitStep";

type Finished = NonNullable<IUnitStep["finished"]>;
type Task = Pick<RunnerTestCase, "id" | "mode" | "result" | "meta">;

/** Save the same two objects Vitest sends to its reporters, after all attempts and cleanups. */
replaySteps.finish = function ({ id, result, meta }: Task, name: string): Finished | undefined {
  if (result?.state !== "pass" && result?.state !== "fail") return undefined;
  // Use the fork's representation. JSON would discard undefined fields and cannot carry cycles.
  try {
    return { id, name, state: result.state, data: serialize({ result, meta }).toString("base64") };
  } catch {
    // A custom non-transferable value requires another execution.
    return undefined;
  }
};

/**
 * Recover only consecutive interrupted attempts of this file, newest first.
 * An ordinary return to suite hooks proves nothing about an earlier test.
 * The loading marker separates runs even when names and IDs agree.
 */
export function replaySteps(
  file: string,
  stops: readonly IUnitStep[],
  steps: Iterable<IUnitStep>,
): (test: Task, name: string) => boolean {
  const finished = new Map<string, Finished>();
  const stopped = new Set<string>();
  let next = stops.length - 1;
  if (next >= 0) {
    let interrupted = false;
    for (const step of steps) {
      if (step.file !== file) continue;
      if (!interrupted) {
        const stop = stops[next]!;
        if (stop.file !== file || stop.id === undefined || stop.id !== step.id ||
          stop.name !== step.name || stop.at !== step.at ||
          stop.worker !== step.worker || stop.attempt !== step.attempt) break;
        stopped.add(JSON.stringify([stop.id, stop.name]));
        interrupted = true;
      }
      const origin = stops[next]!;
      if (step.worker !== origin.worker || step.attempt !== origin.attempt) break;
      if (step.id === undefined) {
        if (--next < 0) break;
        interrupted = false;
      } else if (step.finished && !finished.has(step.finished.id)) {
        finished.set(step.finished.id, step.finished);
      }
    }
  }
  return (test, name) => {
    if (!finished.size || stopped.has(JSON.stringify([test.id, name])) || test.result !== undefined ||
        (test.mode !== "run" && test.mode !== "queued")) return false;
    const prior = finished.get(test.id);
    if (!prior || prior.name !== name) return false;
    const { result, meta }: Pick<Task, "result" | "meta"> = deserialize(Buffer.from(prior.data, "base64"));
    if (result?.state !== "pass" && result?.state !== "fail") return false;
    // In runTest this branch publishes test-prepare and test-finished with
    // the existing result. The collected test and the reported state stay intact.
    test.result = result;
    test.meta = meta;
    test.mode = "skip";
    return true;
  };
}
