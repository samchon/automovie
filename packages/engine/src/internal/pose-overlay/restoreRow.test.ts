import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { restoreRow } from "./restoreRow";

describe("restoreRow", () => {
  test("copies one row's components back and leaves every other row as edited", () => {
    const source = new Float64Array([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const target = new Float64Array([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    restoreRow(source, target, 1, 3);
    assert.deepEqual([...target], [0, 0, 0, 4, 5, 6, 0, 0, 0]);
  });
});
