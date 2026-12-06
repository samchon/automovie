import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { peakInRadians } from "./peakInRadians";

describe("peakInRadians", () => {
  // d/ds of the unit release e^−ζs sin(√(1−ζ²) s)/√(1−ζ²), or its sinh form.
  const slope = (zeta: number, s: number): number => {
    if (zeta < 1) {
      const d: number = Math.sqrt(1 - zeta * zeta);
      return Math.exp(-zeta * s) * (Math.cos(d * s) - (zeta / d) * Math.sin(d * s));
    }
    const h: number = Math.sqrt(zeta * zeta - 1);
    return Math.exp(-zeta * s) * (Math.cosh(h * s) - (zeta / h) * Math.sinh(h * s));
  };

  test("is a quarter turn without damping and one radian at critical damping", () => {
    assert.equal(peakInRadians(0), Math.PI / 2);
    assert.equal(peakInRadians(1), 1);
  });

  test("zeros the release rate on both sides of critical damping", () => {
    for (const zeta of [0.1, 0.5, 0.95, 1.05, 2, 10])
      assert.ok(nclose(slope(zeta, peakInRadians(zeta)), 0, 1e-14), `${zeta}`);
  });

  test("approaches one radian continuously from both sides", () => {
    assert.ok(nclose(peakInRadians(1 - 1e-9), 1, 1e-8));
    assert.ok(nclose(peakInRadians(1 + 1e-9), 1, 1e-8));
  });
});
