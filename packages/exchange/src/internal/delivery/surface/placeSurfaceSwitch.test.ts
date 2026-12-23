import assert from "node:assert/strict";
import { test } from "vitest";

import { placeSurfaceSwitch } from "./placeSurfaceSwitch";

test("takes the coarsest binary fraction of the gap that every clip stores exactly", (): void => {
  assert.equal(placeSurfaceSwitch(0.98, 1.02, [0]), 1);
  assert.equal(placeSurfaceSwitch(0.3, 0.4, [0]), 0.375);
  assert.equal(placeSurfaceSwitch(0.3, 0.5, [0]), 0.5);
  assert.equal(placeSurfaceSwitch(0.3, 0.4, [0.25, 0]), 0.375);
  // No binary64 sum of 0.1 in this range leaves a binary32 difference.
  assert.equal(placeSurfaceSwitch(0.3, 0.4, [0.1]), null);
  // A binary64 step below the binary32 step at 1 holds no such number.
  assert.equal(placeSurfaceSwitch(1 + 2 ** -40, 1 + 2 ** -39, [0]), null);
});
