import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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

  test("never answers below for a zero radius", () => {
    assert.equal(prepareSegmentDistanceSquaredBelow(0)(v(0, 0, 0), v(1, 0, 0), v(0, 0, 0), v(0, 1, 0)), false);
  });
});
