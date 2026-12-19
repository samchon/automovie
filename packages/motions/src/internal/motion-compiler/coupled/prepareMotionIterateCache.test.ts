import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareMotionIterateCache } from "./prepareMotionIterateCache";

test("an iterate's values are read once while it is one of the last two used", () => {
  const read = prepareMotionIterateCache<number>();
  let made: number = 0;
  const at = (x: readonly number[]): number => read(x, (): number => ++made);
  // A new array with the same values is the same iterate.
  assert.equal(at([1, 2]), 1);
  assert.equal(at([1, 2]), 1);
  assert.equal(at([3, 4]), 2);
  assert.equal(at([1, 2]), 1);
  assert.equal(made, 2);
  // A third iterate drops the least recently used, [3, 4].
  assert.equal(at([5, 6]), 3);
  assert.equal(at([1, 2]), 1);
  assert.equal(at([3, 4]), 4);
  // Values, not length alone, name an iterate.
  assert.equal(at([1, 2, 0]), 5);
  assert.equal(made, 5);
});

test("a kept key does not change when the caller's iterate does", () => {
  const read = prepareMotionIterateCache<number>();
  const x: number[] = [1, 2];
  read(x, (): number => 1);
  x[0] = 9;
  assert.equal(read([1, 2], (): number => 2), 1);
});
