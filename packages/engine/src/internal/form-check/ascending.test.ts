import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { ascending } from "./ascending";

describe("ascending", () => {
  test("sorts numbers ascending with nulls last", () => {
    assert.deepEqual([3, null, 1, null, -2].sort(ascending), [-2, 1, 3, null, null]);
    assert.equal(ascending(null, null), 0);
    assert.equal(ascending(null, 5), 1);
    assert.equal(ascending(5, null), -1);
  });
});
