import assert from "node:assert/strict";
import { test } from "vitest";

import { compareDoubles } from "./compareDoubles";

test("compareDoubles agrees with typed order without sorting exceptional pairs", () => {
  const inputs = [-Infinity, -1, -Number.MIN_VALUE, -0, 0, Number.MIN_VALUE, 1, Infinity, NaN];
  const cases = inputs.flatMap((a) => inputs.map((b) => {
    const first = new Float64Array([a, b]).sort()[0];
    return { a, b, expected: Object.is(a, b) ? 0 : Object.is(a, first) ? -1 : 1 };
  }));
  const counts = [4, 8].map((n) => {
    const sort = Float64Array.prototype.sort;
    let calls = 0;
    try {
      Float64Array.prototype.sort = function (by) {
        ++calls;
        sort.call(this, by);
        return this;
      };
      for (let i = 0; i < n; ++i)
        for (const { a, b, expected } of cases)
          assert.equal(compareDoubles(a, b), expected);
    } finally {
      Float64Array.prototype.sort = sort;
    }
    return calls;
  });
  assert.deepEqual(counts, [0, 0]);
});
