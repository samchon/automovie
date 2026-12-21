import assert from "node:assert/strict";
import { test } from "vitest";

import { enteredCount } from "./enteredCount";

test("a seek includes all simultaneous starts on the right and none on the left", () => {
  let reads = 0;
  const rows = Array.from({ length: 1024 }, (_, i) => ({
    get start() { ++reads; return Math.floor(i / 2); },
  }));
  for (const second of [511, 0, 73, 510, 73]) {
    reads = 0;
    const before = enteredCount(rows, (row) => row.start, second, true);
    const after = enteredCount(rows, (row) => row.start, second, false);
    assert.equal(before, second * 2);
    assert.equal(after - before, 2);
    assert.ok(reads <= 22);
  }
});
