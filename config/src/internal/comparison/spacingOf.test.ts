import assert from "node:assert/strict";
import { test } from "vitest";

import { isWithinTolerance } from "./isWithinTolerance";
import { spacingOf } from "./spacingOf";

for (const value of [0, 1e-12, 1, 16_000, -3])
  test(`gives the distance from ${value} to its neighbour`, (): void => {
    const step: number = spacingOf(value, "double");
    const next: number = value + step;
    assert.notEqual(next, value);
    // Nothing lies between the two: the middle rounds to one of them.
    assert.ok([value, next].includes(value + step / 2));
    assert.ok(isWithinTolerance(next, value, step));
    assert.ok(!isWithinTolerance(next, value, 0));
  });

test("gives the wider step of single precision", (): void => {
  assert.equal(spacingOf(1, "single"), 2 ** -23);
  assert.equal(spacingOf(16_000, "single"), 2 ** -10);
  assert.notEqual(Math.fround(1 + spacingOf(1, "single")), 1);
  assert.equal(Math.fround(1 + spacingOf(1, "single") / 2), 1);
});

test("returns NaN for non-finite values and single-precision overflow", (): void => {
  for (const value of [
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    Number.NaN,
  ]) {
    assert.ok(Number.isNaN(spacingOf(value, "double")));
    assert.ok(Number.isNaN(spacingOf(value, "single")));
  }
  assert.ok(Number.isNaN(spacingOf(1e39, "single")));
});
