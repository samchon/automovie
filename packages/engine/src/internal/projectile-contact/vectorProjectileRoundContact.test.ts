import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { vectorProjectileRoundContact } from "./vectorProjectileRoundContact";

describe("vectorProjectileRoundContact", () => {
  test("reads each binary64 component exactly", () => {
    assert.deepEqual(vectorProjectileRoundContact({ x: 0.5, y: -3, z: 0 }), [f(1n, 2n), f(-3n), f(0n)]);
  });

  test("keeps the exact dyadic of a decimal that binary64 cannot hold", () => {
    const [x] = vectorProjectileRoundContact({ x: 0.1, y: 0, z: 0 });
    assert.equal(Number(x.numerator) / Number(x.denominator), 0.1);
    assert.notEqual(x.denominator, 10n);
  });
});
