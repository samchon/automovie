import assert from "node:assert/strict";
import { test } from "vitest";

import { keepHumanOpeningPatches } from "./keepHumanOpeningPatches";

test("remeasures only when an island of outer skin joins an opening", () => {
  for (const island of [false, true]) {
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
    assert.ok(reads.every((count) => count === (island ? 3 : 2)));
  }
});
