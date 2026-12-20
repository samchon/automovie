import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { findDisjointSet } from "./findDisjointSet";

describe("findDisjointSet", () => {
  test("climbs to the root and halves the path it climbs", () => {
    // A chain 4 -> 3 -> 2 -> 1 -> 0.
    const parent: number[] = [0, 0, 1, 2, 3];
    assert.equal(findDisjointSet(parent, 4), 0);
    // Path halving points every other node on the path at its grandparent.
    assert.deepEqual(parent, [0, 0, 0, 2, 2]);
    assert.equal(findDisjointSet(parent, 0), 0);
  });
});
