import assert from "node:assert/strict";
import { test } from "vitest";
import { meanArchetypeMassArithmetic } from "./meanArchetypeMassArithmetic";

test("takes the weighted mean of coordinates", (): void => {
  // (0·1 + 10·3) / 4.
  assert.equal(meanArchetypeMassArithmetic([0, 10], [1, 3]), 7.5);
  assert.equal(meanArchetypeMassArithmetic([0, 0], [1, 3]), 0);
  // A zero weight leaves its coordinate out.
  assert.equal(meanArchetypeMassArithmetic([2, 1000], [5, 0]), 2);
});

test("stays finite for weights whose total overflows and coordinates near the largest value", (): void => {
  const max: number = Number.MAX_VALUE;
  assert.equal(meanArchetypeMassArithmetic([1, 3], [max, max]), 2);
  assert.equal(meanArchetypeMassArithmetic([max, max], [1, 2]), max);
});

test("keeps subnormal coordinates exact", (): void => {
  const least: number = Number.MIN_VALUE;
  assert.equal(meanArchetypeMassArithmetic([least, 3 * least], [1, 1]), 2 * least);
  assert.equal(meanArchetypeMassArithmetic([0.1, 0.7], [1, 1], true), (0.1 + 0.7) / 2);
  assert.equal(meanArchetypeMassArithmetic([Number.MAX_VALUE, 0], [least, Number.MAX_VALUE]), least);
  assert.equal(meanArchetypeMassArithmetic([2 ** 54, 1, -(2 ** 54)], [1, 1, 1], true), 1 / 3);
});

test("refuses mismatched or empty inputs, a negative weight and no positive weight", (): void => {
  for (const [coordinates, weights] of [
    [[1], [1, 2]],
    [[], []],
    [[1, 2], [1, -1]],
    [[1, 2], [0, 0]],
  ] satisfies [number[], number[]][])
    assert.throws(() => meanArchetypeMassArithmetic(coordinates, weights), Error);
});
