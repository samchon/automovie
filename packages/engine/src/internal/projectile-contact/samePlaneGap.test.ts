import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import type { IFirstProjectilePlaneContactPlaneGap } from "./IFirstProjectilePlaneContactPlaneGap";
import { samePlaneGap } from "./samePlaneGap";

describe("samePlaneGap", () => {
  const gap = (quadratic: bigint, linear: bigint, constant: bigint): IFirstProjectilePlaneContactPlaneGap => ({
    quadratic: f(quadratic, 2n),
    linear: f(linear),
    constant: f(constant),
    height: () => f(0n),
  });

  test("matches gaps with equal coefficients, whatever their heights", () => {
    assert.equal(samePlaneGap(gap(-9n, 2n, 1n), { ...gap(-9n, 2n, 1n), height: () => f(5n) }), true);
  });

  test("tells gaps apart by any coefficient", () => {
    assert.equal(samePlaneGap(gap(-9n, 2n, 1n), gap(-8n, 2n, 1n)), false);
    assert.equal(samePlaneGap(gap(-9n, 2n, 1n), gap(-9n, 3n, 1n)), false);
    assert.equal(samePlaneGap(gap(-9n, 2n, 1n), gap(-9n, 2n, 0n)), false);
  });
});
