import assert from "node:assert/strict";
import { test } from "vitest";

import { joinSeconds } from "./joinSeconds";

test("a calculated second gives way to a stated or an earlier one beside it, and a stated one stays", (): void => {
  const [near, fine]: readonly [number, number] = [1e-14, 1e-6];
  // Two calculations of one change, and one that finds a stated change again from either side.
  assert.deepEqual(joinSeconds([0, 1, 2], [0.96, 0.96 + 1e-12, 1 - 1e-9, 1 + 1e-9, 1.5, 2], near, fine), [0, 0.96, 1, 1.5, 2]);
  // What is stated is no rounding, however short it is.
  assert.deepEqual(joinSeconds([0, 1, 1 + 1e-9], [], near, fine), [0, 1, 1 + 1e-9]);
});
