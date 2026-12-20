import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareSegmentDistanceSquaredBelow } from "./prepareSegmentDistanceSquaredBelow";

const v = (x: number, y: number, z: number) => ({ x, y, z });

describe("prepareSegmentDistanceSquaredBelow", () => {
  test("answers whether the segments come strictly closer than the radius", () => {
    const below = prepareSegmentDistanceSquaredBelow(3);
    // The segments are exactly 3 m apart.
    const at = [v(0, 0, 0), v(4, 0, 0), v(1, 3, -3), v(1, 3, 1)] as const;
    assert.equal(below(...at), false);
    assert.equal(prepareSegmentDistanceSquaredBelow(3 + 1e-9)(...at), true);
    assert.equal(prepareSegmentDistanceSquaredBelow(3 - 1e-9)(...at), false);
  });

  test("decides by the scaled norm beyond the ordinary square range", () => {
    // 1e-160 m apart squares below 2^-1000; 1e160 m apart squares above 2^1000.
    const tiny = [v(0, 0, 0), v(1, 0, 0), v(0, 1e-160, 0), v(1, 1e-160, 0)] as const;
    assert.equal(prepareSegmentDistanceSquaredBelow(2e-160)(...tiny), true);
    assert.equal(prepareSegmentDistanceSquaredBelow(1e-160)(...tiny), false);
    const far = [v(0, 0, 0), v(1, 0, 0), v(0, 1e160, 0), v(1, 1e160, 0)] as const;
    assert.equal(prepareSegmentDistanceSquaredBelow(2e160)(...far), true);
    assert.equal(prepareSegmentDistanceSquaredBelow(1e160)(...far), false);
  });

  test("splits adjacent binary64 radii at power-of-two scales across the range", () => {
    const axis = [v(0, 0, 0), v(1, 0, 0)] as const;
    for (const radius of [2 ** -530, 1, 2 ** 520]) {
      const below = prepareSegmentDistanceSquaredBelow(radius);
      // Below a power of two the spacing is half the spacing above it.
      for (const [offset, expected] of [
        [radius * (1 - 2 ** -53), true],
        [radius, false],
        [radius * (1 + 2 ** -52), false],
      ] as const)
        assert.equal(below(...axis, v(0, offset, 0), v(1, offset, 0)), expected, `${radius} at ${offset}`);
      // A diagonal offset of radius / 2 on two axes is radius / sqrt(2) away.
      assert.equal(below(...axis, v(0, radius / 2, radius / 2), v(1, radius / 2, radius / 2)), true);
    }
  });

  test("never answers below for a zero or negative radius and always for an infinite one", () => {
    assert.equal(prepareSegmentDistanceSquaredBelow(0)(v(0, 0, 0), v(1, 0, 0), v(0, 0, 0), v(0, 1, 0)), false);
    const axis = [v(0, 0, 0), v(1, 0, 0)] as const;
    for (const [radius, expected] of [[-1, false], [0, false], [Infinity, true]] as const)
      assert.equal(prepareSegmentDistanceSquaredBelow(radius)(...axis, ...axis), expected);
  });
});
