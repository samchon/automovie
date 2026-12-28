import assert from "node:assert/strict";
import { test } from "vitest";

import { isWithinTolerance } from "./isWithinTolerance.ts";
import { spacingOf } from "./spacingOf.ts";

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
