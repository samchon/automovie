import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import { hermitePeak } from "./hermitePeak";
import { hermiteRateCoefficients } from "./hermiteRateCoefficients";

const k = (n: bigint) => makeMotionKeyFraction(n);

describe("hermitePeak", () => {
  test("finds a single axis's interior vertex: 3Δ/2T for zero end tangents", () => {
    assert.equal(hermitePeak([hermiteRateCoefficients(k(1n), k(0n), k(0n))]), 1.5);
  });

  test("keeps the larger endpoint when the vertex lies outside the open span", () => {
    // m0 = 3, m1 = 0 over a unit slope: the vertex is at u = 1, so |m0| rules.
    assert.equal(hermitePeak([hermiteRateCoefficients(k(1n), k(3n), k(0n))]), 3);
  });

  test("combines axes at their shared stationary point", () => {
    const rate = hermiteRateCoefficients(k(1n), k(0n), k(0n));
    const peak = hermitePeak([rate, rate, hermiteRateCoefficients(k(0n), k(0n), k(0n))]);
    assert.ok(peak !== undefined && Math.abs(peak - 1.5 * Math.SQRT2) <= 1e-15);
  });

  test("certifies a constant speed exactly", () => {
    const peak = hermitePeak([hermiteRateCoefficients(k(3n), k(3n), k(3n)), hermiteRateCoefficients(k(4n), k(4n), k(4n))]);
    assert.equal(peak, 5);
  });
});
