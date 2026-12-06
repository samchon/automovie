import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fitSweepSpline } from "./fitSweepSpline";

describe("fitSweepSpline", () => {
  test("passes through its knots and repeats with the period", () => {
    const knots: Float64Array = Float64Array.from([0, 1, 2, 3]);
    const values: Float64Array = Float64Array.from([0, 1, 0, -1]);
    const f: (x: number) => number = fitSweepSpline(knots, values, 4);
    for (let i: number = 0; i < 4; ++i) {
      assert.ok(Math.abs(f(knots[i]!) - values[i]!) <= 1e-12, `knot ${i}`);
      assert.ok(Math.abs(f(knots[i]! + 4) - values[i]!) <= 1e-12, `+4 ${i}`);
      assert.ok(Math.abs(f(knots[i]! - 8) - values[i]!) <= 1e-12, `-8 ${i}`);
    }
    for (const x of [0.25, 1.5, 3.75])
      assert.ok(Math.abs(f(x + 4) - f(x)) <= 1e-12, `period ${x}`);
  });

  test("keeps constant values constant between the knots", () => {
    const f: (x: number) => number = fitSweepSpline(
      Float64Array.from([0, 0.3, 0.7]),
      Float64Array.from([2, 2, 2]),
      1,
    );
    for (const x of [0, 0.1, 0.5, 0.9, 1.3])
      assert.ok(Math.abs(f(x) - 2) <= 1e-12, `${x}`);
  });

  test("keeps a periodic odd sample symmetric about its zero", () => {
    // Values odd about x = 0 on a symmetric periodic grid give an odd spline.
    const f: (x: number) => number = fitSweepSpline(
      Float64Array.from([0, 1, 2, 3]),
      Float64Array.from([0, 1, 0, -1]),
      4,
    );
    for (const x of [0.3, 0.6, 0.9])
      assert.ok(Math.abs(f(x) + f(-x)) <= 1e-12, `${x}`);
  });
});
