import assert from "node:assert/strict";
import { test } from "vitest";

import { nrows } from "../../assertions/nrows.ts";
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
    assert.ok(reads <= size);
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
    assert.ok(reads <= rows.length);
  }
});

test("Track shared failures by diagnostic identity through dependent checks", () => {
  const file = "packages/geometry/src/internal/model-runtime/formedExtrusion.ts";
  const issue = `${file}(13,7): error TS11783: [require-array-sort-compare] order`;
  const repeated = issue.replaceAll("/", "\\").replace("(13,7):", ":13:7 -");
  const rows: IUnitRow[] = [
    { file: "build", state: "failed", reason: issue },
    { file: "host", state: "failed", reason: repeated },
    { file: "test-build", state: "failed", reason: [
      issue, issue.replace("13,7", "13,8"), issue.replace("formedExtrusion", "poseFormedMesh"),
      issue.replace("require-array-sort-compare", "other"), "not a diagnostic",
    ].join("\r\n") },
  ];
  const { lines, recap } = describeUnits(rows);
  assert.deepEqual(lines.slice(5), [
    `Suite failure: build > ${issue}\n  Also in host > ${repeated}\n  Also in test-build > ${issue}`,
    ...rows[2]!.reason!.split("\r\n").slice(1).map((line) => "Suite failure: test-build > " + line),
  ]);
  assert.match(recap, /3 failed, .*5 suite errors$/u);
  const repaired = rows.map(({ file }): IUnitRow => ({ file, state: "passed" }));
  assert.deepEqual(describeUnits([...rows, ...repaired]), describeUnits(repaired));
});

test("Retain original negative controls and record every changed tolerance", () => {
  const file = "limits.test.ts";
  const limit = 0.25;
  const outside = 1 + limit + Number.EPSILON;
  const compare = (value: number, tolerance: number): IUnitRow["state"] =>
    nrows([[value]], [[1]], tolerance) ? "passed" : "failed";
  const rows: IUnitRow[] = [
    { file, state: "failed", reason: "outside original bound" },
    { file, test: "at original bound", state: compare(1 + limit, limit) },
    { file, test: "outside original bound", state: compare(outside, limit) },
    { file, test: "same input after relaxation", state: compare(outside, limit + Number.EPSILON) },
    { file, id: "interrupted", test: "rollback", state: "not finished" },
    { file, id: "unverified", test: "replacement", state: "not run" },
  ];
  const { lines } = describeUnits(rows);
  assert.equal(lines[2], "failed: limits.test.ts, 2 of 5 tests passed, heap unknown");
  assert.deepEqual(lines.slice(3), [
    "failed: limits.test.ts > outside original bound",
    "not finished: limits.test.ts > rollback",
    "not run: limits.test.ts > replacement",
    "Suite failure: limits.test.ts > outside original bound",
  ]);
});
