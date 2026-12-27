import assert from "node:assert/strict";
import { test } from "vitest";

import { projectHumanWrist } from "./projectHumanWrist";

test.each([4, 8])("each of %s palm points uses one projection, including misses", (n): void => {
  for (const found of [0, 1, n]) {
    const notes: Parameters<typeof projectHumanWrist>[3] = [];
    let reads: number = 0;
    const { end, turns } = projectHumanWrist({
      reach: { from: 0, to: 3, root: 0, depth: 0 },
      placeOf: () => ++reads <= found ? 2.75 : null,
      bearing: (_, direction) => ({ direction, out: [1, 0, 0] }),
    }, Array.from({ length: n }, () => [1, 2, 3] as const), 0.125, notes);
    assert.equal(reads, n);
    assert.equal(end, found ? 2.625 : 3);
    assert.deepEqual(turns, Array.from({ length: n }, (_, i) => i < found ? 2.75 : 3));
    assert.equal(notes.length, found === n ? 0 : 1);
    if (found < n) assert.ok(notes[0]!.detail.includes(`${n - found} of ${n}`));
  }
});
