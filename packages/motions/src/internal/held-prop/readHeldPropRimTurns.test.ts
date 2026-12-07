
import assert from "node:assert/strict";
import { test } from "vitest";
import { readHeldPropRimTurns } from "./readHeldPropRimTurns";

test("keeps the first trial on the facing side and mirrors search order", (): void => {
  const right = readHeldPropRimTurns("right");
  const left = readHeldPropRimTurns("left");

  assert.deepEqual(right.slice(0, 3), [0, 45, -45]);
  assert.equal(left.length, right.length);
  assert.equal(left[0], 0);
  for (let index = 1; index < right.length; index++)
    assert.equal(left[index], -right[index]!);
});
