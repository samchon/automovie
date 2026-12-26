import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test, type RunnerTask, type TestError } from "vitest";
import type {
  Reporter,
  TestCase,
  TestModule,
  TestSpecification,
  Vitest,
} from "vitest/node";

import { FILE_LIMIT_MS } from "./FILE_LIMIT_MS";
import { HANG_LIMIT_MS } from "./HANG_LIMIT_MS";
import type { IHeapUse } from "./IHeapUse";
import type { IUnitRow } from "./IUnitRow";
import { appendJsonLine } from "./appendJsonLine";
import { createTestRow } from "./createTestRow";
import { createUnitLedger } from "./createUnitLedger";
import { readHeapUse } from "./readHeapUse";
import { readJsonLines } from "./readJsonLines";
import { readTaskOutcome } from "./readTaskOutcome";

const MIB: number = 1024 * 1024;

type State = "passed" | "failed" | "pending" | "skipped";

interface IExample {
  id: string;
  fullName: string;
  state: State;
  errors?: TestError[];
}

/** The time limit of every reported test, in milliseconds. */
const LIMIT: number = 100;

/** The members of a test that the ledger reads. */
interface IReportedCase {
  project: { config: { root: string } };
  module: { children?: unknown };
  id: string;
  fullName: string;
  result(): { state: State; errors?: TestError[] };
  diagnostic(): { duration: number } | undefined;
  options: { timeout: number };
  meta(): object;
}

/** The reported members of a module whose tests ended in the given states. */
function reported(
  name: string,
  state: State | "queued",
  tests: Record<string, State> | IExample[],
  ms: number = 5,
): TestModule {
  const project: IReportedCase["project"] = { config: { root: "/package" } };
  const module: IReportedCase["module"] = {};
  const examples: IExample[] = Array.isArray(tests) ? tests : Object.entries(tests).map(
    ([fullName, own], index: number): IExample => ({ id: String(index), fullName, state: own }),
  );
  const cases: IReportedCase[] = examples.map(
    ({ id, fullName, state: own, errors }: IExample): IReportedCase => ({
      project,
      module,
      id,
      fullName,
      result: () => ({ state: own, errors }),
      diagnostic: (): { duration: number } | undefined =>
        own === "pending" ? undefined : { duration: ms },
      options: { timeout: LIMIT },
      meta: (): object => ({}),
    }),
  );
  return Object.assign(module, {
    project,
    moduleId: `/package/src/${name}`,
    state: (): State | "queued" => state,
    diagnostic: (): { duration: number } => ({ duration: 9 }),
    meta: (): object =>
      state === "pending" ? {} : { heap: { peak: 30 * MIB, kept: 10 * MIB } },
    children: {
      allTests: (wanted?: State): IReportedCase[] =>
        cases.filter(
          (one: IReportedCase): boolean => wanted === undefined || one.result().state === wanted,
        ),
    },
  }) as unknown as TestModule;
}

test("integration coverage compares collected IDs with streamed and recovered verdicts", async (): Promise<void> => {
  const folder: string = fs.mkdtempSync(path.join(os.tmpdir(), "integration-ledger-"));
  try {
    const log: string[] = [];
    const ledger: Reporter = createUnitLedger(folder, ["src/effect.integration.test.ts"]);
    ledger.onInit?.({ logger: { log: (line: string): number => log.push(line) } } as unknown as Vitest);
    const file: TestModule = reported("effect.integration.test.ts", "passed", {
      recovered: "passed", skipped: "skipped",
    });
    await ledger.onTestRunStart?.([file as unknown as TestSpecification]);
    await ledger.onTestModuleCollected?.(file);
    await ledger.onTestModuleEnd?.(file);
    await assert.rejects(async (): Promise<void> => {
      await ledger.onTestRunEnd?.([file], [], "passed");
    }, /skipped/u);
    assert.ok(log.includes("Integration: 1 files, 1 of 2 collected tests passed."));
  } finally {
    fs.rmSync(folder, { recursive: true });
  }
});

test("lists what passed, failed and never ran after a worker died, and what filled its heap", async (): Promise<void> => {
  const folder: string = fs.mkdtempSync(path.join(os.tmpdir(), "unit-ledger-"));
  try {
    const log: string[] = [];
    const ledger: Reporter = createUnitLedger(folder);
    ledger.onInit?.({ logger: { log: (line: string): number => log.push(line) } } as unknown as Vitest);
    const done: TestModule = reported("done.test.ts", "failed", { adds: "passed", divides: "failed" });
    const died: TestModule = reported("died.test.ts", "pending", { starts: "passed", fills: "pending", follows: "pending" });
    const modules: TestModule[] = [done, died, reported("later.test.ts", "queued", {})];
    await ledger.onTestRunStart?.(modules as unknown as TestSpecification[]);
    for (const module of [done, died])
      for (const one of module.children.allTests())
        if (one.result().state !== "pending")
          await ledger.onTestCaseResult?.(one as TestCase);
    await ledger.onTestModuleEnd?.(done);
    fs.writeFileSync(path.join(folder, "report.1.json"), JSON.stringify({
      header: { event: "Allocation failed - JavaScript heap out of memory" },
      javascriptStack: { stack: ["at fill (solve.ts:1:1)"] },
      javascriptHeap: { usedMemory: 90 * MIB, heapSpaces: { new_space: { used: 0 }, code_space: { used: 10 * MIB }, old_space: { used: 80 * MIB } } },
    }));
    await ledger.onTestRunEnd?.(modules, [], "failed");
    assert.deepEqual(log, [
      "Test files: 0 passed, 1 failed, 0 not finished, 0 skipped, 2 not run.",
      "Tests: 2 passed, 1 failed, 0 not finished, 0 skipped, 2 not run. A file that never loaded has no test names.",
      "failed: src/done.test.ts, 1 of 2 tests passed, heap peak 30 MiB, kept 10 MiB",
      "not run: src/died.test.ts, 1 of 3 tests passed, heap unknown",
      "not run: src/later.test.ts, 0 of 0 tests passed, heap unknown",
      "failed: src/done.test.ts > divides",
      "not run: src/died.test.ts > fills",
      "not run: src/died.test.ts > follows",
      "Worker died: Allocation failed - JavaScript heap out of memory",
      "  heap 90 MiB: old_space 80 MiB, code_space 10 MiB",
      "  at fill (solve.ts:1:1)",
    ]);
    const rows: IUnitRow[] = fs.readFileSync(path.join(folder, "units.jsonl"), "utf8")
      .trimEnd().split("\n").map((line: string): IUnitRow => JSON.parse(line));
    assert.deepEqual(rows.slice(0, 3).map((
      { file, state }: IUnitRow,
    ): string[] => [file, state]), [
      ["src/done.test.ts", "not run"], ["src/died.test.ts", "not run"], ["src/later.test.ts", "not run"],
    ]);
    assert.ok(rows.some((row: IUnitRow): boolean => row.test === "adds" && row.state === "passed" && row.ms === 5));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test("keeps a test that reached its time limit apart from one that failed", (): void => {
  const states: string[] = [LIMIT - 1, LIMIT].map((ms: number): string => {
    const [own]: Iterable<TestCase> = reported("slow.test.ts", "failed", { waits: "failed" }, ms).children.allTests();
    return createTestRow(own!).state;
  });
  assert.deepEqual(states, ["failed", "not finished"]);
});

test("recovers missing results by file and ID without replacing a streamed verdict or a worker stop", async (): Promise<void> => {
  const folder: string = fs.mkdtempSync(path.join(os.tmpdir(), "unit-ledger-"));
  try {
    const log: string[] = [];
    const ledger: Reporter = createUnitLedger(folder);
    ledger.onInit?.({ logger: { log: (line: string): number => log.push(line) } } as unknown as Vitest);
    const interrupted: TestModule = reported("first.test.ts", "pending", [
      { id: "0", fullName: "opens", state: "passed" },
      { id: "1", fullName: "meets", state: "failed", errors: [{ name: "AssertionError", message: "miss" }] },
      ...Array.from({ length: 15 }, (_, index: number): IExample =>
        ({ id: String(index + 2), fullName: "meets", state: "pending" })),
    ]);
    const second: TestModule = reported("second.test.ts", "pending", {
      opens: "passed", meets: "pending", omitted: "skipped",
    });
    const modules: TestModule[] = [interrupted, second, reported("later.test.ts", "queued", {})];
    await ledger.onTestRunStart?.(modules as unknown as TestSpecification[]);
    const [first]: Iterable<TestCase> = interrupted.children.allTests();
    await ledger.onTestCaseResult?.(first!);
    const streamed: TestModule = reported("second.test.ts", "pending", { opens: "passed", meets: "failed" });
    const [, failure]: Iterable<TestCase> = streamed.children.allTests();
    await ledger.onTestCaseResult?.(failure!);
    const file: string = path.join(folder, "units.jsonl");
    const before: IUnitRow[] = readJsonLines<IUnitRow>(file);
    assert.deepEqual(before.slice(3), [createTestRow(first!), createTestRow(failure!)]);
    const stop: IUnitRow = { file: "src/first.test.ts", state: "not finished", ms: FILE_LIMIT_MS, reason: "stopped" };
    appendJsonLine(file, stop);
    await ledger.onTestRunEnd?.(modules, [], "failed");
    const rows: IUnitRow[] = readJsonLines<IUnitRow>(file);
    assert.deepEqual(rows.filter((row: IUnitRow): boolean => row.id === undefined), [...before.slice(0, 3), stop]);
    const tests: IUnitRow[] = rows.filter((row: IUnitRow): boolean => row.id !== undefined);
    assert.equal(tests.length, 20);
    assert.deepEqual(tests.filter((row: IUnitRow): boolean => row.file === stop.file)
      .map(({ id, state }: IUnitRow): string[] => [id!, state]), [
      ["0", "passed"], ["1", "failed"],
      ...Array.from({ length: 15 }, (_, index: number): string[] => [String(index + 2), "not run"]),
    ]);
    assert.equal(tests.find((row: IUnitRow): boolean => row.file === stop.file && row.id === "1")?.reason, "miss");
    assert.deepEqual(log.slice(0, 5), [
      "Test files: 0 passed, 0 failed, 1 not finished, 0 skipped, 2 not run.",
      "Tests: 2 passed, 2 failed, 0 not finished, 1 skipped, 15 not run. A file that never loaded has no test names.",
      "not finished: src/first.test.ts, 1 of 17 tests passed, heap unknown",
      "not run: src/second.test.ts, 1 of 3 tests passed, heap unknown",
      "not run: src/later.test.ts, 0 of 0 tests passed, heap unknown",
    ]);
    assert.equal(log.filter((line: string): boolean => line === "failed: src/second.test.ts > meets").length, 1);
  } finally {
    fs.rmSync(folder, { recursive: true });
  }
});

test("classifies reported and runner failures by the errors before elapsed time", (): void => {
  const assertion: TestError = { name: "AssertionError", message: "2 !== 1", stack: "at count" };
  const timeout: TestError = { name: "TestTimeoutError", message: "test timed out" };
  const hook: TestError = { name: "HookTimeoutError", message: "hook timed out" };
  const meta: { heap: IHeapUse } = { heap: { peak: 50, kept: 20 } };
  const examples: [number, number, TestError[], IUnitRow["state"]][] = [
    [132215.924892, HANG_LIMIT_MS, [assertion], "failed"],
    [LIMIT, LIMIT, [timeout, assertion], "failed"],
    [LIMIT, LIMIT, [assertion, hook], "failed"],
    [LIMIT - 1, LIMIT, [timeout], "not finished"],
    [LIMIT - 1, LIMIT, [hook], "not finished"],
    [LIMIT, LIMIT, [{ message: "Test timed out in 100ms." }], "failed"],
    [LIMIT, LIMIT, [], "not finished"],
    [LIMIT, 0, [], "failed"],
  ];
  const expected: object[] = [];
  const results: object[] = [];
  for (const [duration, limit, errors, state] of examples) {
    const [sample]: Iterable<TestCase> = reported("slow.test.ts", "failed", { waits: "failed" }).children.allTests();
    const { project, module, fullName, id }: TestCase = sample!;
    const row: IUnitRow = createTestRow({
      project, module, fullName, id, options: { timeout: limit },
      meta: () => meta, diagnostic: () => ({ duration }), result: () => ({ state: "failed", errors }),
    } as unknown as TestCase);
    const task: RunnerTask = {
      type: "test", meta, timeout: limit, result: { state: "fail", duration, errors },
    } as unknown as RunnerTask;
    const outcome: Omit<IUnitRow, "file"> = {
      state, ms: duration, heap: meta.heap,
      ...(errors.length > 0 ? { reason: errors.map((error: TestError): string => error.stack ?? error.message).join("\n") } : {}),
    };
    expected.push({ file: "src/slow.test.ts", id, test: fullName, ...outcome }, outcome);
    results.push(row, readTaskOutcome(task));
  }
  assert.deepEqual(results, expected);
  const [retried]: Iterable<TestCase> = reported("retried.test.ts", "passed", [
    { id: "0", fullName: "tries", state: "passed", errors: [assertion] },
  ], LIMIT + 1).children.allTests();
  assert.equal(createTestRow(retried!).state, "passed");
  assert.equal(readTaskOutcome({
    type: "test", meta, timeout: LIMIT, result: { state: "pass", duration: LIMIT + 1, errors: [assertion] },
  } as unknown as RunnerTask).state, "passed");
});

test("reads the peak before a collection and the rest after the last one", (): void => {
  type Collections = Parameters<typeof readHeapUse>[0];
  function collection(before: number, after: number): Collections[number] {
    return {
      beforeGC: { heapStatistics: { usedHeapSize: before } },
      afterGC: { heapStatistics: { usedHeapSize: after } },
    } as Collections[number];
  }
  assert.deepEqual(readHeapUse([collection(70, 20), collection(50, 30)], 40), { peak: 70, kept: 30 });
  assert.deepEqual(readHeapUse([collection(70, 20)], 90), { peak: 90, kept: 20 });
  assert.deepEqual(readHeapUse([], 15), { peak: 15, kept: 15 });
});
