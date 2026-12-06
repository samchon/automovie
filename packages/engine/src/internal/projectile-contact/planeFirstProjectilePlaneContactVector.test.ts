import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { planeFirstProjectilePlaneContactVector } from "./planeFirstProjectilePlaneContactVector";

describe("planeFirstProjectilePlaneContactVector", () => {
  test("reads each binary64 component as an exact fraction", () => {
    assert.deepEqual(planeFirstProjectilePlaneContactVector({ x: 0.25, y: -2, z: 0 }), {
      x: f(1n, 4n),
      y: f(-2n),
      z: f(0n),
    });
  });
});
