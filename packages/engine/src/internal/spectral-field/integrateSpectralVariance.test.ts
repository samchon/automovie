import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { integrateSpectralVariance } from "./integrateSpectralVariance";

describe("integrateSpectralVariance", () => {
  test("integrates a constant density over its band", () => {
    assert.ok(
      Math.abs(integrateSpectralVariance((): number => 2, 0.5, 1.5) - 2) <= 1e-15,
    );
  });

  test("integrates a cubic exactly with eight Gauss-Legendre nodes", () => {
    // Integral of k^3 over [1, 3] is (81 - 1) / 4.
    const variance: number = integrateSpectralVariance(
      (k: number): number => k ** 3,
      1,
      3,
    );
    assert.ok(Math.abs(variance - 20) <= 1e-13, `${variance}`);
  });
});
