import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tensionSplineAdmits } from "./tensionSplineAdmits";

describe("tensionSplineAdmits", () => {
  const steps: number[] = [0, 0, 1, 1];
  const knots: number[] = [0, 1, 2, 3];

  test("admits a line and leaves its zero second derivatives", () => {
    const m: Float64Array = new Float64Array(3).fill(9);
    const scratch: Float64Array = new Float64Array(7 * 3 + 17);
    assert.equal(
      tensionSplineAdmits([0, 1, 2], [0, 1, 2], 3, 0, 0, m, scratch),
      true,
    );
    for (const value of m) assert.ok(Math.abs(value) <= 1e-15);
  });

  test("rejects the cubic step's undershoot and leaves its derivatives", () => {
    // The natural cubic has M = (0, 2, -2, 0); its first segment
    // (t^3 - t) / 3 reaches -0.128 near t = 9/16, below -0.1.
    const m: Float64Array = new Float64Array(4);
    const scratch: Float64Array = new Float64Array(7 * 4 + 17);
    assert.equal(tensionSplineAdmits(knots, steps, 4, 0, 0, m, scratch), false);
    assert.ok(Math.abs(m[1]! - 2) <= 1e-15);
    assert.ok(Math.abs(m[2]! + 2) <= 1e-15);
  });

  test("admits the same step at a high tension", () => {
    const m: Float64Array = new Float64Array(4);
    const scratch: Float64Array = new Float64Array(7 * 4 + 17);
    assert.equal(tensionSplineAdmits(knots, steps, 4, 0, 64, m, scratch), true);
  });
});
