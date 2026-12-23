import type { RunnerTask, RunnerTestCase, RunnerTestSuite } from "vitest";

/** Every test of a suite, nested ones included. */
export function listRunnerTests(suite: RunnerTestSuite): RunnerTestCase[] {
  return suite.tasks.flatMap((task: RunnerTask): RunnerTestCase[] =>
    task.type === "test" ? [task] : listRunnerTests(task),
  );
}
