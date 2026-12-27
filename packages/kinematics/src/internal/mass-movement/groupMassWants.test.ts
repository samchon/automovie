import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMassWant } from "./IMassWant";
import { groupMassWants } from "./groupMassWants";

test("a wish can lie within reach of two adjacent keys, in either declaration order", (): void => {
  const want = (second: number, rank: number): IMassWant => ({ second, rank, along: [], weight: 1 });
  const near = 0.5;
  const keys = [0, 0.75, 1.5];
  const wishes = [want(1, 1), want(0.5, 2), want(-near, 3), want(0.75, 4),
    want(-near - Number.EPSILON, 5), want(2, 6), want(2 + 2 * Number.EPSILON, 7)];
  for (const order of [wishes, [...wishes].reverse()]) {
    const accepts = (wish: IMassWant): boolean => wish.rank !== 4;
    const expected = keys.map((key) => order.filter((wish) =>
      Math.abs(key - wish.second) <= near && accepts(wish)));
    assert.deepEqual(groupMassWants(keys, order, near, accepts), expected);
  }
});
