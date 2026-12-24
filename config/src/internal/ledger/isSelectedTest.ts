import type { RunnerTestCase } from "vitest";

/** Whether the run's name filter and the test's own mode let it run. */
export function isSelectedTest(test: RunnerTestCase): boolean {
  return test.mode !== "skip" && test.mode !== "todo";
}
