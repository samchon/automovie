import assert from "node:assert/strict";
import { test } from "vitest";

import { searchSorted } from "./searchSorted";

const KEYS: readonly number[] = [0, 1, 1, 1, 4];

test("places a value before its equals on the left and after them on the right", () => {
  assert.equal(searchSorted(KEYS, 1, "left"), 1);
  assert.equal(searchSorted(KEYS, 1, "right"), 4);
  assert.equal(searchSorted(KEYS, 2, "left"), 4);
  assert.equal(searchSorted(KEYS, 2, "right"), 4);
});

test("reaches both ends and an empty table", () => {
  assert.equal(searchSorted(KEYS, -1, "right"), 0);
  assert.equal(searchSorted(KEYS, 5, "left"), 5);
  assert.equal(searchSorted([], 0, "left"), 0);
});

test("reads only the leading keys a caller names", () => {
  const padded: Float64Array = Float64Array.of(1, 2, 0, 0);
  assert.equal(searchSorted(padded, 3, "left", 2), 2);
  assert.equal(searchSorted(padded, 1, "right", 2), 1);
});
