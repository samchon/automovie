import assert from "node:assert/strict";
import * as path from "node:path";
import {
  beforeAll,
  describe,
  type RunnerTestSuite,
  test,
  type TestError,
  vi,
} from "vitest";

import type { IUnitStep } from "./IUnitStep";
import StepRunner from "./StepRunner.ts";
import { readUnitOutcome } from "./readUnitOutcome.ts";

const { written, stops } = vi.hoisted(() => ({
  written: [] as IUnitStep[],
  stops: [] as IUnitStep[],
}));

vi.mock("node:fs", () => ({
  existsSync: (name: string) => path.basename(name) === "stopped.jsonl",
  readFileSync: () => stops.map((step) => JSON.stringify(step) + "\n").join(""),
  appendFileSync(name: string, text: string): void {
    assert.equal(path.basename(name), "steps.jsonl");
    written.push(JSON.parse(text));
  },
}));

// The next runner is loaded before the next file's setup. Only the runner
// imported above may write into this suite's in-memory step list.
vi.doUnmock("node:fs");
vi.resetModules();

describe("step records", () => {
  beforeAll(() => {
    written.length = stops.length = 0;
  }, 13_000);

  test("name the stopped test and suite without running the body or recording a completed attempt", async ({ task }) => {
    const file = path.basename(task.file.filepath);
    const name = "step records > blocked";
    const suite: RunnerTestSuite = { ...task.suite!, name: "closing", id: "closing" };
    const blocked = { ...task, id: "blocked", name: "blocked", context: task.context, timeout: 5000 };
    stops.push(
      { file, id: blocked.id, at: 1, name },
      { file, id: suite.id, at: 2, name: "hooks of closing" },
      { file: "other.ts", id: task.suite!.id, at: 3, name: "hooks of step records" },
    );
    vi.stubEnv("UNIT_LEDGER", "/ledger");
    try {
      const runner = new StepRunner({
        root: path.dirname(task.file.filepath),
        experimental: { viteModuleRunner: true },
        hookTimeout: 4000,
      } as ConstructorParameters<typeof StepRunner>[0]);
      runner.onCollectStart(task.file);
      try {
        await runner.onBeforeRunSuite(task.suite!);
        await runner.onBeforeRunTask(blocked);
        let calls = 0;
        const errors: TestError[] = [];
        try {
          runner.onBeforeTryTask(blocked, { retry: 0, repeats: 0 });
          ++calls;
        } catch (error) {
          assert.ok(error instanceof Error);
          errors.push({ name: error.name, message: error.message });
        }
        blocked.result = { state: "fail", errors };
        runner.onAfterRunTask(blocked);
        await runner.onBeforeRunSuite(suite);
        assert.equal(calls, 0);
        assert.equal(readUnitOutcome("failed", errors, 0, 5000).state, "not finished");
        assert.equal(suite.result?.state, "fail");
        assert.equal(suite.result?.errors?.[0]?.name, "TestTimeoutError");
        assert.deepEqual(written.map((step) => [step.name, step.limitMs, step.finished]), [
          ["loading", undefined, undefined],
          ["hooks of step records", 13000, undefined],
          [name, 5000, undefined],
          ["hooks of step records", 13000, undefined],
          ["hooks of closing", 4000, undefined],
        ]);
        assert.ok(errors[0]?.message.includes(name));
        assert.ok(suite.result.errors?.[0]?.message.includes("hooks of closing"));
      } finally {
        await runner.onBeforeRunTask(task);
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
