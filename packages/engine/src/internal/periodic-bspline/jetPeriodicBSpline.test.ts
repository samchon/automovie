import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluatePeriodicBSpline } from "./evaluatePeriodicBSpline";
import { jetPeriodicBSpline } from "./jetPeriodicBSpline";

describe("jetPeriodicBSpline", () => {
  const coefficients: number[] = [1, 0.4, -1, 0.2, -0.3, 0, 1, 0.5, -1, -0.2];

  it("agrees with the value and first derivative reader", () => {
    for (const t of [0, 0.7, 2.5, 6]) {
      const jet = jetPeriodicBSpline(coefficients, 5, t);
      const value = evaluatePeriodicBSpline(coefficients, 5, t);
      for (let k: number = 0; k < 4; k++) assert.equal(jet[k], value[k]);
    }
  });

  it("returns second derivatives that match central differences of the first", () => {
    const h: number = 1e-6;
    for (const t of [0.3, 2.2, 4.4]) {
      const [, , , , ddx, ddz] = jetPeriodicBSpline(coefficients, 5, t);
      const after = jetPeriodicBSpline(coefficients, 5, t + h);
      const before = jetPeriodicBSpline(coefficients, 5, t - h);
      assert.ok(Math.abs((after[2] - before[2]) / (2 * h) - ddx) <= 1e-5);
      assert.ok(Math.abs((after[3] - before[3]) / (2 * h) - ddz) <= 1e-5);
    }
  });
});
