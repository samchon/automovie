import assert from "node:assert/strict";
import { test } from "vitest";

import { trimHumanHair } from "./trimHumanHair";

test("a hair past its length ends on its own way where the length is spent", (): void => {
  // Three up, then four across: the length of five is spent two across.
  const hair: Float64Array = Float64Array.from([0, 0, 0, 0, 3, 0, 4, 3, 0]);
  trimHumanHair(hair, 5);
  assert.deepEqual([...hair], [0, 0, 0, 0, 2.5, 0, 2, 3, 0]);
});

test("a hair within its length keeps every point", (): void => {
  const hair: Float64Array = Float64Array.from([0, 0, 0, 0, 3, 0, 4, 3, 0]);
  trimHumanHair(hair, 7);
  assert.deepEqual([...hair], [0, 0, 0, 0, 3, 0, 4, 3, 0]);
});

test("points that fall together do not hold up the cut", (): void => {
  const hair: Float64Array = Float64Array.from([0, 0, 0, 0, 0, 0, 0, 4, 0]);
  trimHumanHair(hair, 2);
  assert.deepEqual([...hair], [0, 0, 0, 0, 1, 0, 0, 2, 0]);
});
