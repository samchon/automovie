import assert from "node:assert/strict";
import { test } from "vitest";

import { orderSeconds } from "./orderSeconds";

test("rank includes the question even between two instants and counts repeated seconds once", (): void => {
  for (const length of [32, 64]) {
    const descending = Array.from({ length }, (_, i) => length - i);
    const seconds = Float64Array.of(...descending, Infinity, 0, -0, ...descending);
    const expected = descending.map((one) => one + 1);
    assert.deepEqual(orderSeconds({ second: -1, seconds }).seconds, Float64Array.of(...expected, Infinity, 1, 1, ...expected));
    assert.deepEqual(orderSeconds({ second: 0.5, seconds }).seconds, Float64Array.of(...descending, Infinity, -1, -1, ...descending));
    assert.deepEqual(orderSeconds({ second: 0, seconds }).seconds, Float64Array.of(...descending, Infinity, 0, 0, ...descending));
  }
});
