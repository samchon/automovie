import assert from "node:assert/strict";
import { test } from "vitest";

import { changeHumanSkinBoundary } from "./changeHumanSkinBoundary";

test("rejecting an extension restores every edge and slot before the next trial", () => {
  for (const n of [32, 64]) {
    const boundary = Array.from({ length: n }, (_, i) => i);
    const original = boundary.slice();
    const positions = Int32Array.from([...original, -1, -1]);
    const changes: number[] = [];
    for (const edge of [n, ~1, ~2, n + 1, ~0]) changeHumanSkinBoundary(boundary, positions, changes, edge);
    assert.equal(changes.length, 8);
    assert.equal(boundary[1], n);
    changeHumanSkinBoundary(boundary, positions, changes);
    assert.deepEqual(boundary, original);
    assert.deepEqual([...positions], [...original, -1, -1]);
    assert.deepEqual(changes, []);
    changeHumanSkinBoundary(boundary, positions, changes, ~1);
    assert.equal(boundary[1], n - 1);
    assert.equal(positions[n - 1], 1);
    assert.equal(positions[1], -1);
  }
});
