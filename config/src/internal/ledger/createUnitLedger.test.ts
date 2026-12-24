import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";
import type {
  Reporter,
  TestCase,
  TestModule,
  TestSpecification,
  Vitest,
} from "vitest/node";

import type { IUnitRow } from "./IUnitRow";
import { createTestRow } from "./createTestRow";
import { createUnitLedger } from "./createUnitLedger";
import { readHeapUse } from "./readHeapUse";

const MIB: number = 1024 ** 2;

type State = "passed" | "failed" | "pending";

/** The time limit of every reported test, in milliseconds. */
const LIMIT: number = 100;

/** The members of a test that the ledger reads. */
interface IReportedCase {
  project: { config: { root: string } };
  module: { children?: unknown };
  fullName: string;
  result(): { state: State };
  diagnostic(): { duration: number } | undefined;
  options: { timeout: number };
  meta(): object;
}

/** The reported members of a module whose tests ended in the given states. */
function reported(
  name: string,
  state: State | "queued",
  tests: Record<string, State>,
  ms: number = 5,
): TestModule {
  const project: IReportedCase["project"] = { config: { root: "/package" } };
  const module: IReportedCase["module"] = {};
  const cases: IReportedCase[] = Object.entries(tests).map(
    ([fullName, own]: [string, State]): IReportedCase => ({
      project,
      module,
      fullName,
      result: (): { state: State } => ({ state: own }),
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
