import assert from "node:assert/strict";
import { test } from "vitest";

import { sameValue } from "./sameValue";

test("a reowned view compares only its elements in the same representation", () => {
  for (const n of [32, 64]) {
    const full = Float64Array.from({ length: n + 2 }, (_, i) => i - 1);
    const view = full.subarray(1, -1);
    assert.ok(sameValue([view], [view.slice()]));
    assert.ok(!sameValue(view, Int32Array.from(view)));
    assert.ok(!sameValue(view, view.subarray(0, -1)));
    const other = view.slice();
    other[0] = -0;
    assert.ok(!sameValue(view, other));
    assert.ok(!sameValue([view], [view, undefined]));
    assert.ok(!sameValue(view, [...view]));
  }
});
