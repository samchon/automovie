import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingRange } from "./drawingRange";

void test("folds the least and greatest value of any iterable", (): void => {
  assert.deepEqual(drawingRange([3, -1, 2]), { min: -1, max: 3 });
  assert.deepEqual(drawingRange(new Set([5])), { min: 5, max: 5 });
});

void test("returns the inverted infinite range for no values", (): void => {
  assert.deepEqual(drawingRange([]), {
    min: Number.POSITIVE_INFINITY,
    max: Number.NEGATIVE_INFINITY,
  });
});
