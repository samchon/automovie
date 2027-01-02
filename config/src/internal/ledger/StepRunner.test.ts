import assert from "node:assert/strict";
import * as path from "node:path";
import {
  beforeAll,
  describe,
  TestRunner,
  type RunnerTestCase,
  type RunnerTestSuite,
  test,
  type TestError,
  vi,
} from "vitest";

import type { IUnitStep } from "./IUnitStep";
import StepRunner from "./StepRunner.ts";
import { readLastStep } from "./readLastStep.ts";
import { readUnitOutcome } from "./readUnitOutcome.ts";

const { written, stops } = vi.hoisted(() => ({
  written: [] as IUnitStep[],
  stops: [] as IUnitStep[],
}));

vi.mock("node:fs", () => ({
  existsSync: (name: string) => ["stopped.jsonl", "steps.jsonl"].includes(path.basename(name)),
  readFileSync: () => stops.map((step) => JSON.stringify(step) + "\n").join(""),
  openSync: () => Buffer.from(written.map((step) => JSON.stringify(step) + "\n").join("")),
  fstatSync: (data: Buffer) => ({ size: data.length, blksize: 1024 }),
  readSync: (data: Buffer, target: Buffer, offset: number, size: number, start: number) =>
    data.copy(target, offset, start, start + size),
  closeSync: () => {},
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
    written.length = 0;
    stops.length = 0;
  }, 13_000);

  test("records actual entries, restorations and changed names across file attempts", async ({ task }) => {
    written.length = 0;
    stops.length = 0;
    vi.stubEnv("UNIT_LEDGER", "/ledger");
    const calls: string[] = [];
    const callback = vi.spyOn(TestRunner, "getTestFn").mockImplementation((test) =>
      () => { calls.push((test as typeof task).name); });
    const runner = new StepRunner({
      root: path.dirname(task.file.filepath),
      experimental: { viteModuleRunner: true },
      hookTimeout: 4000,
    } as ConstructorParameters<typeof StepRunner>[0]);
    const errors = [{ name: "AssertionError", message: "first" }, { name: "Error", message: "second" }];
    const file = { ...task.file, meta: { ...task.file.meta } };
    async function run(id: string, name: string, hang = false): Promise<void> {
      const item: RunnerTestCase = { ...task, file, meta: {}, id, name, context: task.context, mode: "run", result: undefined };
      await runner.onBeforeRunTask(item);
      assert.deepEqual(Reflect.get(item.meta, "unitAttempt"), { attempt: stops.length + 1, worker: process.pid });
      if (item.mode === "skip") {
        assert.deepEqual(item.result?.errors, errors);
        assert.deepEqual(readLastStep("steps.jsonl", path.basename(task.file.filepath)), written.at(-2));
        return;
      }
      try {
        runner.onBeforeTryTask(item, { retry: 0, repeats: 0 });
        await runner.runTask(item);
      } catch (error) {
        assert.ok(error instanceof Error && error.name === "TestTimeoutError");
        item.result = { state: "fail", errors: [{ name: error.name, message: error.message }] };
        runner.onAfterRunTask(item);
        return;
      }
      if (hang) stops.push(written.at(-1)!);
      else {
        item.result = { state: "fail", errors };
        runner.onAfterRunTask(item);
      }
    }
    try {
      for (const attempt of [1, 2]) {
        runner.onCollectStart(file);
        assert.deepEqual(Reflect.get(file.meta, "unitAttempt"), { attempt, worker: process.pid });
        await runner.onBeforeRunSuite(task.suite!);
        await run("prior", "prior");
        await run("blocked", "blocked", attempt === 1);
      }
      await run("blocked", "renamed");
      assert.deepEqual(calls, ["prior", "blocked", "renamed"]);
      assert.ok(written.every((entry) => entry.worker === process.pid));
      assert.deepEqual(written.flatMap(({ finished, attempt }) =>
        finished ? [[attempt, finished.id, finished.state]] : []),
      [[1, "prior", "fail"], [2, "blocked", "fail"]]);
      assert.deepEqual(written.map(({ phase, attempt, id }) => [attempt, phase, id]), [
        [1, "loading", undefined], [1, "hooks", task.suite!.id],
        [1, "test", "prior"], [1, "body", "prior"], [1, "hooks", task.suite!.id],
        [1, "test", "blocked"], [1, "body", "blocked"],
        [2, "loading", undefined], [2, "hooks", task.suite!.id],
        [2, "restored", "prior"], [2, "stopped", "blocked"], [2, "hooks", task.suite!.id],
        [2, "test", "blocked"], [2, "body", "blocked"], [2, "hooks", task.suite!.id],
      ]);
      for (const [i, step] of written.entries()) if (step.phase === "body") {
        assert.equal(step.at, written[i - 1]!.at);
        assert.ok(step.enteredAt! >= step.at);
      }
    } finally {
      callback.mockRestore();
      await runner.onBeforeRunTask(task);
      vi.unstubAllEnvs();
      written.length = 0;
      stops.length = 0;
    }
  });

  test("name the stopped test and suite without running the body or recording a completed attempt", async ({ task }) => {
    written.length = 0;
    stops.length = 0;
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
