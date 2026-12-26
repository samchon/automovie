import assert from "node:assert/strict";
import { test } from "vitest";

import { orderRings } from "./orderRings";

test("among the slots that could come next the least one comes first, and a ring comes as one", (): void => {
  // Slot 0 waits for 4, slots 1 and 3 need each other, and slot 2 waits for nothing.
  const needs = [[4], [3], [], [1, 2], [], [0, 3]];
  assert.deepEqual(orderRings(needs), [
    { members: [2], after: [] },
    { members: [1, 3], after: [0] },
    { members: [4], after: [] },
    { members: [0], after: [2] },
    { members: [5], after: [1, 3] },
  ]);
  assert.deepEqual(orderRings([]), []);
});
