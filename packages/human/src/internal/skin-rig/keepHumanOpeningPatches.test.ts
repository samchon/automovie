import assert from "node:assert/strict";
import { test } from "vitest";

import { keepHumanOpeningPatches } from "./keepHumanOpeningPatches";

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
