import assert from "node:assert/strict";
import { test } from "vitest";

import { sliceSortedRange } from "./sliceSortedRange";

test("keeps both ends of the range and nothing for a range between two values", () => {
  const values: readonly number[] = [0, 0.25, 0.5, 1];
  assert.deepEqual(sliceSortedRange(values, 0.25, 1), [0.25, 0.5, 1]);
  assert.deepEqual(sliceSortedRange(values, 0.3, 0.4), []);
  assert.deepEqual(sliceSortedRange(values, 0.5, 0.25), []);
});
