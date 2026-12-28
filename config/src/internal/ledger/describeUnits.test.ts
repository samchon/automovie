import assert from "node:assert/strict";
import { test } from "vitest";

import type { IUnitRow } from "./IUnitRow";
import { describeUnits } from "./describeUnits.ts";

test("reads each final test verdict once for the totals, file and failure list", () => {
  for (const size of [8, 16]) {
    let reads = 0;
    const tests = Array.from({ length: size }, (_, i): IUnitRow => ({
      file: "a", test: String(i),
      get state() {
        ++reads;
        return i === 0 ? "failed" as const : "passed" as const;
      },
    }));
    const { lines } = describeUnits([{ file: "a", test: "0", state: "passed" }, ...tests]);
    assert.equal(lines[2], `not run: a, ${size - 1} of ${size} tests passed, heap unknown`);
    assert.deepEqual(lines.slice(3), ["failed: a > 0"]);
    assert.equal(reads, size);
  }
});

test("the job recap keeps the final file and case totals when the log loses its opening lines", () => {
  const file = "suite.test.ts";
  const rows: IUnitRow[] = [
    { file, state: "not run" },
    { file, state: "failed", reason: "setup timeout\ncleanup failure" },
    { file: "load.test.ts", state: "failed", reason: "collection failure" },
    { file: "pending.test.ts", state: "not run" },
    { file: "stopped.test.ts", state: "not finished", reason: "worker stopped" },
    { file, id: "1", test: "same", state: "failed" },
    { file, id: "1", test: "same", state: "passed" },
    { file, id: "2", test: "same", state: "skipped" },
    { file, id: "3", test: "unfinished", state: "not finished" },
    { file, id: "4", test: "pending", state: "not run" },
    { file, id: "5", test: "long".repeat(9000), state: "failed" },
  ];
  const { lines, recap } = describeUnits(rows);
  assert.equal(recap,
    "4 files (0 passed, 2 failed, 1 not finished, 0 skipped, 1 not run) | " +
    "5 tests (1 passed, 1 failed, 1 not finished, 1 skipped, 1 not run) | 3 suite errors");
  assert.ok(lines.includes(`failed: ${file} > ${"long".repeat(9000)}`));
  assert.deepEqual(lines.slice(-3), [
    "Suite failure: suite.test.ts > setup timeout",
    "Suite failure: suite.test.ts > cleanup failure",
    "Suite failure: load.test.ts > collection failure",
  ]);
});

test("the ledger counts each verdict once, including unfinished tests and retries", () => {
  const states: IUnitRow["state"][] = ["failed", "not finished", "not run", "failed", "passed", "skipped"];
  for (const times of [1, 2]) {
    let reads = 0;
    const rows = Array.from({ length: times * states.length }, (
      _,
      i,
    ): IUnitRow => ({
      file: String(i),
      get state() {
        ++reads;
        return states[i % states.length]!;
      },
    }));
    const { lines } = describeUnits([
      { file: "0", state: "not run" }, ...rows,
      { file: "1", id: "same", test: "first", state: "not finished" },
      { file: "1", id: "same", test: "first", state: "failed" },
      { file: "1", id: "second", test: "first", state: "passed" },
    ]);
    assert.equal(lines[0],
      `Test files: ${times} passed, ${2 * times} failed, ${times} not finished, ${times} skipped, ${times} not run.`);
    assert.equal(lines[1], "Tests: 1 passed, 1 failed, 0 not finished, 0 skipped, 0 not run. A file that never loaded has no test names.");
    assert.equal(lines.at(-1), "failed: 1 > first");
    // One read for the summary and one for the line of the file.
    assert.equal(reads, 2 * rows.length);
  }
});
