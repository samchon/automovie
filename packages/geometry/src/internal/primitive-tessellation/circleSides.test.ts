import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { circleSides } from "./circleSides";

describe("circleSides", () => {
  test("takes the fewest sides that keep to the deviation, at any size", () => {
    for (const [radius, deviation] of [[1, 0.001], [0.3, 0.02], [12, 0.5], [1, 1e-8]] as const)
      for (const scale of [1, 2 ** -20, 2 ** 20]) {
        const sides: number = circleSides(radius * scale, deviation * scale);
        // Stable half-angle sagitta formula: 2 r sin^2(pi / (2 n)) avoids 1 - cos cancellation.
        const under = (n: number): number => {
          const s: number = Math.sin(Math.PI / (2 * n));
          return 2 * radius * s * s;
        };
        assert.ok(under(sides) <= deviation * (1 + 1e-12), `${sides}: ${under(sides)} > ${deviation}`);
        assert.ok(under(sides - 1) > deviation, `${sides - 1}: ${under(sides - 1)} <= ${deviation}`);
      }
    // pi / (2 asin(sqrt(0.0005))) = 70.242.
    assert.equal(circleSides(1, 0.001), 71);
  });

  test("keeps a triangle for a deviation of half the radius or more, and four immediately below", () => {
    assert.deepEqual(
      [circleSides(1, 0.5 - 2 ** -54), circleSides(1, 0.5), circleSides(1, 0.5 + 2 ** -53)],
      [4, 3, 3],
    );
    assert.deepEqual([circleSides(1, 1), circleSides(1, 5), circleSides(1, 0.5), circleSides(0, 0.001)], [3, 3, 3, 3]);
    assert.throws(() => circleSides(-1, 0.001), RangeError);
    assert.throws(() => circleSides(-Number.MIN_VALUE, 0.001), RangeError);
    assert.throws(() => circleSides(Infinity, 0.001), RangeError);
    assert.throws(() => circleSides(1, 0), RangeError);
    assert.throws(() => circleSides(1, -0.1), RangeError);
    assert.throws(() => circleSides(1, Number.MIN_VALUE), RangeError);
    assert.throws(() => circleSides(1, Infinity), RangeError);
    assert.throws(() => circleSides(Number.MAX_VALUE, 0.001), RangeError);
  });
});
