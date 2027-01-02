import assert from "node:assert/strict";
import { describe, test } from "vitest";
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

  test("integrates degree-15 x^15 exactly and a two-node control misses the bound", () => {
    const variance: number = integrateSpectralVariance(
      (k: number): number => k ** 15,
      0,
      1,
    );
    assert.ok(Math.abs(variance - 1 / 16) <= 1e-13, `${variance}`);
    // Two-node Gauss-Legendre is exact only through degree 3; on x^15 it misses 1/16 widely.
    const a: number = (1 - 1 / Math.sqrt(3)) / 2;
    const b: number = (1 + 1 / Math.sqrt(3)) / 2;
    const twoNode: number = 0.5 * (a ** 15 + b ** 15);
    assert.ok(Math.abs(twoNode - 1 / 16) > 0.04, `two-node control ${twoNode}`);
  });
});
