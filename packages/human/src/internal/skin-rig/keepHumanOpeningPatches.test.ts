import assert from "node:assert/strict";
import { test } from "vitest";

import { keepHumanOpeningPatches } from "./keepHumanOpeningPatches";

test.each([32, 64])("one label per corner identifies all edges on a closed belt of %i sides", (count) => {
  const indices: number[] = [];
  for (let i = 0; i < count; ++i) {
    const next = (i + 1) % count;
    indices.push(i, next, count, next, i, count + 1);
  }
  const labels = new Int32Array(count + 2);
  let reads = 0;
  const changed = keepHumanOpeningPatches(indices, new Proxy(labels, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key);
    },
  }));
  assert.equal(changed, false);
  assert.ok(labels.every((v) => v === 0));
  // The only root is looked up and stored once, then each vertex is checked for removal.
  assert.ok(reads <= indices.length + 2 + labels.length, String(reads));
});

for (const island of [false, true])
  test(`one pass over the patch edges ${island ? "with" : "without"} an island`, () => {
    const labels = Int32Array.from([0, 0, 1, 1, island ? 0 : 1, 1]);
    const indices = [0, 1, 2, 2, 3, 4, 0, 1, 5];
    const reads = new Uint32Array(indices.length);
    keepHumanOpeningPatches(new Proxy(indices, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads[Number(key)]!;
        return Reflect.get(target, key);
      },
    }), labels);
    assert.deepEqual([...labels], [0, 0, 1, 1, 1, 0]);
    assert.ok(reads.every((count) => count <= 1), String(reads));
  });

test("filling a patch unites both banks before the largest opening is chosen", (): void => {
  // The two banks have three vertices each. Once the island between them
  // fills they win over the separate patch of four, which then disappears.
  const labels = Int32Array.of(0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1);
  keepHumanOpeningPatches([
    0, 1, 2, 0, 3, 4, 3, 4, 5, 4, 5, 6, 6, 7, 8, 7, 8, 9, 0, 10, 11, 10, 11, 12, 11, 12, 13,
  ], labels);
  assert.deepEqual([...labels], [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0]);
});

test("a skin island touching two openings keeps the first adjoining label", (): void => {
  for (const first of [1, 2]) {
    const labels = Int32Array.of(0, 0, 0, first, first, 0, 3 - first, 3 - first);
    keepHumanOpeningPatches([0, 1, 2, 3, 4, 5, 5, 6, 7], labels);
    assert.deepEqual([...labels], [0, 0, 0, first, first, first, 3 - first, 3 - first]);
  }
});

test("equal islands keep the first vertex even when a later triangle draws it last", () => {
  for (const last of [[3, 0, 1], [1, 3, 0], [0, 3, 1]]) {
    const labels = Int32Array.of(1, 1, 1, 1, 1, 1, 0);
    const indices = [5, 4, 2, ...last, 6, 6, 6];
    const incident: number[] = [];
    assert.equal(keepHumanOpeningPatches(indices, labels, incident), true);
    assert.deepEqual(labels, Int32Array.of(1, 1, 0, 1, 0, 0, 0));
    assert.deepEqual(incident, indices.slice(0, 6));
  }
});
