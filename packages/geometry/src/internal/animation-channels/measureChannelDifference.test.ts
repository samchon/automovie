import assert from "node:assert/strict";
import { test } from "vitest";

import { measureChannelDifference } from "./measureChannelDifference";

test("a distance is over three axes, also where its square leaves binary64", () => {
  for (const scale of [1, 1e-200, 1e200])
    assert.ok(Math.abs(measureChannelDifference("distance", [3 * scale, 1, 0], [0, 1, 4 * scale]) / (5 * scale) - 1) <= 4 * Number.EPSILON);
  assert.equal(measureChannelDifference("distance", [1, 2, 3], [1, 2, 3]), 0);
});

test("a component is the largest difference of one number", () => {
  assert.equal(measureChannelDifference("component", [1, 5, -2], [1.5, 3, -2]), 2);
});

test("a turn ignores sign and length and refuses numbers that are no orientation", () => {
  const valid: number[] = [1, 2, 3, 4];
  assert.equal(measureChannelDifference("turn", valid, [-1, -2, -3, -4]), 0);
  assert.ok(Math.abs(measureChannelDifference("turn", [0, 0, 0, 1], [0, 0, 5, 5]) - Math.PI / 2) <= 4 * Number.EPSILON);
  for (const value of [0, Infinity]) {
    const invalid: number[] = [0, value, 0, 0];
    assert.equal(measureChannelDifference("turn", invalid, invalid), Infinity);
    assert.equal(measureChannelDifference("turn", valid, invalid), Infinity);
  }
});

test("values without components or with another number of them cannot be compared", () => {
  for (const measure of ["distance", "turn", "component"] as const) {
    assert.equal(measureChannelDifference(measure, [], []), Infinity);
    assert.equal(measureChannelDifference(measure, [0, 0, 0, 1], [0, 0, 0]), Infinity);
  }
});
