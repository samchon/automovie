import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { latticeRange } from "./latticeRange";

void test("widens the span by the reach before dividing by the pitch", (): void => {
  // (0 - 0.5 - 0) / 1 floors to -1, (3 + 0.5 - 0) / 1 ceils to 4.
  assert.deepEqual(latticeRange(0, 3, 0, 1, 0.5), { min: -1, max: 4 });
  // Offset origin: (1 - 0 - 0.25) / 0.5 = 1.5 -> 1, (2 - 0.25) / 0.5 = 3.5 -> 4.
  assert.deepEqual(latticeRange(1, 2, 0.25, 0.5, 0), { min: 1, max: 4 });
});

void test("refuses an unordered span", (): void => {
  assert.throws(() => latticeRange(5, 1, 0, 1, 0), /must be ordered/);
});
