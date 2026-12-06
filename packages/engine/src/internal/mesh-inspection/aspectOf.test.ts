import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { aspectOf } from "./aspectOf";

describe("aspectOf", () => {
  test("is the longest edge squared over twice the area, 2 / sqrt(3) for an equilateral triangle", () => {
    const h: number = Math.sqrt(3) / 2;
    assert.ok(Math.abs(aspectOf([0, 0, 0, 1, 0, 0, 0.5, h, 0], 0, 1, 2) - 2 / Math.sqrt(3)) <= 1e-15);
    // Right isosceles legs 1: longest^2 = 2, twice the area = 1.
    assert.equal(aspectOf([0, 0, 0, 1, 0, 0, 0, 1, 0], 0, 1, 2), 2);
    assert.equal(aspectOf([0, 0, 0, 1, 0, 0, 0, 1, 0], 2, 0, 1), 2);
  });

  test("is infinite for collinear corners and scale invariant across the binary64 range", () => {
    assert.equal(aspectOf([0, 0, 0, 1, 1, 1, 2, 2, 2], 0, 1, 2), Infinity);
    for (const scale of [2 ** -600, 2 ** 600])
      assert.equal(aspectOf([0, 0, 0, scale, 0, 0, 0, scale, 0], 0, 1, 2), 2);
    // Corners whose differences overflow are rescaled before measuring.
    const big: number = Number.MAX_VALUE;
    // Legs 2m and m with m = big / 2^1023: longest^2 = 5 m^2, twice the area 2 m^2.
    assert.ok(Math.abs(aspectOf([-big, 0, 0, big, 0, 0, -big, big, 0], 0, 1, 2) - 2.5) <= 1e-15);
  });
});
