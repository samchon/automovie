import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { circleSides } from "./circleSides";

describe("circleSides", () => {
  test("takes the fewest sides that keep to the deviation, at any size", () => {
    for (const [radius, deviation] of [[1, 0.001], [0.3, 0.02], [12, 0.5]] as const)
      for (const scale of [1, 2 ** -20, 2 ** 20]) {
        const sides: number = circleSides(radius * scale, deviation * scale);
        const under = (n: number): number => radius * (1 - Math.cos(Math.PI / n));
        assert.ok(under(sides) <= deviation * (1 + 1e-9) && under(sides - 1) > deviation, String(sides));
      }
    // pi / acos(0.999) = 70.2.
    assert.equal(circleSides(1, 0.001), 71);
  });

  test("keeps a triangle for a deviation of the radius or more", () => {
    assert.deepEqual([circleSides(1, 1), circleSides(1, 5), circleSides(1, 0.5), circleSides(0, 0.001)], [3, 3, 3, 3]);
    assert.throws(() => circleSides(-1, 0.001), RangeError);
    assert.throws(() => circleSides(Number.MAX_VALUE, 0.001), RangeError);
  });
});
