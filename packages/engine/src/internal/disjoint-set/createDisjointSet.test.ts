import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createDisjointSet } from "./createDisjointSet";

describe("createDisjointSet", () => {
  test("starts every element as its own root", () => {
    assert.deepEqual(createDisjointSet(4), [0, 1, 2, 3]);
    assert.deepEqual(createDisjointSet(0), []);
  });
});
