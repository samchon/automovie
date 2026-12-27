import assert from "node:assert/strict";
import { test } from "vitest";

import { readInstants } from "./readInstants";

test("a second that stands for several is read before the first and behind the last of them", (): void => {
  const at = readInstants([0, 1, 2], [2, 1 + 4e-10, 1 - 1e-10, 0.5, 1 + 2e-10], 1e-6);
  assert.deepEqual([at(1, "left"), at(1, "right")], [1 - 1e-10, 1 + 4e-10]);
  // One that stands for itself, and one that is too far from any, change nothing.
  assert.deepEqual([at(0, "right"), at(2, "left"), at(0.5, "right")], [0, 2, 0.5]);
});
