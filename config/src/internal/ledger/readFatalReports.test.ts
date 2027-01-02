import assert from "node:assert/strict";
import * as path from "node:path";
import { test, vi } from "vitest";

import { createUnitLedger } from "./createUnitLedger.ts";
import { readFatalReports } from "./readFatalReports.ts";

const { files, reads, written } = vi.hoisted(() => ({
  files: new Map<string, string>(),
  reads: [] as string[],
  written: [] as string[],
}));

// Only the run folder and the Actions output are external to the reporter.
vi.mock("node:fs", () => ({
  existsSync: (name: string) => files.has(path.basename(name)),
  readdirSync: () => [...files.keys()],
  readFileSync(name: string): string {
    const file = path.basename(name);
    reads.push(file);
    return files.get(file)!;
  },
  appendFileSync(name: string, text: string): void {
    assert.equal(name, "output");
    written.push(text);
  },
}));

// Keep the imported reporter, but release its ledger modules before Vitest
// loads the next file's runner, which happens before that file's setup.
vi.doUnmock("node:fs");
vi.resetModules();

test("fatal reports print every readable worker even after an incomplete file", () => {
  files.clear();
  files.set("report.3.json", JSON.stringify({
    header: { event: "exhausted" },
    javascriptHeap: { usedMemory: 1048576, heapSpaces: { old: { used: 1048576 } } },
    javascriptStack: { stack: ["  at solve"] },
  }));
  files.set("report.2.json", "{");
  const lines: string[] = [];
  assert.throws(() => readFatalReports("/ledger/config", (line) => lines.push(line)), {
    name: "AggregateError", message: "Incomplete worker reports",
  });
  assert.deepEqual(lines, ["Worker died: exhausted", "  heap 1 MiB: old 1 MiB", "  at solve"]);
});

test("a torn fatal report cannot hide later workers or the unfinished package recap", async () => {
  const report = JSON.stringify({
    header: { event: "exhausted" },
    javascriptHeap: { usedMemory: 1024, heapSpaces: {} },
  });
  for (const size of [8, 16]) {
    files.clear();
    reads.length = 0;
    written.length = 0;
    const order = size === 8
      ? [0, 1, 2, 3, 4, 5, 6, 7]
      : [0, 1, 10, 11, 12, 13, 14, 15, 2, 3, 4, 5, 6, 7, 8, 9];
    const names = order.map((i) => `report.${i}.json`);
    for (const name of [...names].reverse()) files.set(name, report);
    files.set(names[0]!, "{");
    files.set(names[1]!, "{}");
    files.set("report.bad.json.old", "ignored");
    files.set("units.jsonl", [
      { file: "one", state: "failed", reason: "collection" },
      { file: "two", state: "failed", reason: "hooks" },
      { file: "two", id: "t", test: "broken", state: "failed" },
      { file: "two", id: "u", test: "pending", state: "not run" },
      { file: "three", state: "not finished" },
      { file: "three", id: "t", test: "timed out", state: "not finished" },
    ].map((row) => JSON.stringify(row)).join("\n") + "\n");

    const ledger = createUnitLedger("/ledger/config", "output");
    const error = await (async () => {
      try {
        await ledger.onTestRunEnd?.([], [], "failed");
      } catch (cause) {
        return cause;
      }
    })();
    assert.deepEqual(reads, ["units.jsonl", ...names]);
    assert.deepEqual(written, [
      "unit_config=failed | 3 files (0 passed, 2 failed, 1 not finished, 0 skipped, 0 not run) | " +
      "3 tests (0 passed, 1 failed, 1 not finished, 0 skipped, 1 not run) | 2 suite errors | 0 unhandled errors\n",
    ]);
    assert.ok(error instanceof AggregateError);
    assert.deepEqual(error.errors.map((e: Error) => e.message), [
      `Cannot read ${names[0]}`, `Cannot read ${names[1]}`,
    ]);
  }
});

test("the job recap identifies interrupted files and unhandled errors on a single bounded line", async () => {
  files.clear();
  written.length = 0;
  files.set("units.jsonl", [
    { file: "done", state: "not run" },
    { file: "done", state: "passed" },
    { file: "interrupted", state: "not run" },
    { file: "interrupted", id: "t", test: "pending", state: "not run" },
  ].map((row) => JSON.stringify(row)).join("\n") + "\n");
  const ledger = createUnitLedger("/ledger/config", "output");
  await ledger.onTestRunEnd?.([], [
    { name: "Error", message: "broken\r\nunit_config=passed" },
    { name: "TypeError", message: "interrupted " + "x".repeat(9000) },
  ], "failed");
  const lines = written.join("").trimEnd().split("\n");
  assert.equal(lines.length, 2);
  assert.match(lines[0]!, /^unit_config=failed .* 2 unhandled errors$/u);
  assert.ok(lines[1]!.startsWith("issues_config="));
  assert.ok(lines[1]!.length < 2048);
  assert.ok(!lines[1]!.includes("\r"));
  const issues = JSON.parse(lines[1]!.slice("issues_config=".length));
  assert.deepEqual(issues.slice(0, 2), [
    "not run: interrupted, 0 of 1 tests passed, heap unknown",
    "not run: interrupted > pending",
  ]);
  assert.equal(issues[2], "Error: broken\r\nunit_config=passed");
  assert.match(issues[3], /^TypeError: interrupted x+…$/u);
});

test("the next runner writes its loading step outside the reporter's filesystem", async ({ task }) => {
  const steps: string[] = [];
  vi.stubEnv("UNIT_LEDGER", "/next");
  vi.doMock("node:fs", () => ({
    existsSync: () => false,
    appendFileSync(name: string, line: string): void {
      assert.equal(name, path.resolve("/next", "ledger", "steps.jsonl"));
      steps.push(JSON.parse(line).name);
    },
  }));
  try {
    // Vitest loads the next runner before it runs that file's setup.
    const { default: Runner } = await import("./StepRunner.ts");
    const runner = new Runner({
      root: path.dirname(task.file.filepath),
      experimental: { viteModuleRunner: true },
    } as ConstructorParameters<typeof Runner>[0]);
    runner.onCollectStart(task.file);
    assert.deepEqual(steps, ["loading"]);
  } finally {
    vi.doUnmock("node:fs");
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
