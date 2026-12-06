import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { taperedTipCompliance } from "./taperedTipCompliance";

describe("taperedTipCompliance", () => {
  // The integral of u^3 / (1 - q u) over [0, 1], with q = 1 - taper.
  const quadrature = (taper: number): number => {
    const q = 1 - taper;
    const count = 400_000;
    let sum = 0;
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      sum += u ** 3 / (1 - q * u);
    }
    return sum / count;
  };

  test("gives a cylinder a quarter", () => {
    assert.equal(taperedTipCompliance(1), 0.25);
  });

  test("integrates the slope over the taper by series and by logarithm", () => {
    for (const taper of [0.8, 1.2, 0.5, 0.1, 2])
      assert.ok(Math.abs(taperedTipCompliance(taper) - quadrature(taper)) < 1e-8, String(taper));
  });

  test("joins the two forms where they switch", () => {
    const below = taperedTipCompliance(0.75 - 1e-9);
    const above = taperedTipCompliance(0.75 + 1e-9);
    assert.ok(Math.abs(below - above) < 1e-8);
  });
});
