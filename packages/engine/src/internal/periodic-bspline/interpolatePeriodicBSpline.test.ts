import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluatePeriodicBSpline } from "./evaluatePeriodicBSpline";
import { interpolatePeriodicBSpline } from "./interpolatePeriodicBSpline";

describe("interpolatePeriodicBSpline", () => {
  it("passes through every sample at its knot phase to rounding", () => {
    const n: number = 12;
    const samples: [number, number][] = Array.from({ length: n }, (_, m) => {
      const phase: number = (2 * Math.PI * m) / n;
      return [2 * Math.cos(phase) + 0.3 * Math.cos(3 * phase), Math.sin(phase)];
    });
    const coefficients: number[] = interpolatePeriodicBSpline(samples);
    assert.equal(coefficients.length, 2 * n);
    for (const [m, [x, z]] of samples.entries()) {
      const [cx, cz] = evaluatePeriodicBSpline(coefficients, n, (2 * Math.PI * m) / n);
      assert.ok(Math.abs(cx - x) <= 1e-9, `x ${m}`);
      assert.ok(Math.abs(cz - z) <= 1e-9, `z ${m}`);
    }
  });

  it("keeps constant samples as constant control points", () => {
    const coefficients: number[] = interpolatePeriodicBSpline(
      Array.from({ length: 6 }, (): [number, number] => [5, -1]),
    );
    for (let j: number = 0; j < 6; j++) {
      assert.ok(Math.abs(coefficients[j]! - 5) <= 1e-12);
      assert.ok(Math.abs(coefficients[6 + j]! + 1) <= 1e-12);
    }
  });
});
