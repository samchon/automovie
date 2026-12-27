import assert from "node:assert/strict";
import { test } from "vitest";

import type { IUnitRow } from "./IUnitRow";
import { describeUnits } from "./describeUnits.ts";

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
    const lines = describeUnits([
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
