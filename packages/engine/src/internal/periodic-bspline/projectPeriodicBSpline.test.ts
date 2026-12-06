import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluatePeriodicBSpline } from "./evaluatePeriodicBSpline";
import { interpolatePeriodicBSpline } from "./interpolatePeriodicBSpline";
import { projectPeriodicBSpline } from "./projectPeriodicBSpline";

describe("projectPeriodicBSpline", () => {
  /** Samples of a curve at M uniform phases. */
  function sample(count: number, curve: (t: number) => [number, number]): [number, number][] {
    return Array.from({ length: count }, (_, m) => curve((2 * Math.PI * m) / count));
  }

  it("recovers the control points of samples drawn from a spline of the same count", () => {
    const control: number[] = [2, 1, -1, -2, 0.5, 0, 1, 0, -1, 0.5];
    const samples = sample(20, (t) => {
      const [x, z] = evaluatePeriodicBSpline(control, 5, t);
      return [x, z];
    });
    const fitted: number[] = projectPeriodicBSpline(samples, 5);
    for (const [k, value] of control.entries())
      assert.ok(Math.abs(fitted[k]! - value) <= 1e-9, `control ${k}`);
  });

  it("matches interpolation when it has exactly one sample per control point", () => {
    const samples = sample(8, (t) => [Math.cos(t) + 0.2 * Math.sin(2 * t), Math.sin(t)]);
    const projected: number[] = projectPeriodicBSpline(samples, 8);
    const interpolated: number[] = interpolatePeriodicBSpline(samples);
    for (const [k, value] of interpolated.entries())
      assert.ok(Math.abs(projected[k]! - value) <= 1e-9, `control ${k}`);
  });

  it("damps a short wave under a cutoff and keeps the mean", () => {
    const n: number = 16;
    const wave = (t: number): [number, number] => [3 + 0.5 * Math.cos(7 * t), 0];
    const plain: number[] = projectPeriodicBSpline(sample(4 * n, wave), n);
    const smooth: number[] = projectPeriodicBSpline(sample(4 * n, wave), n, 2);
    const spread = (c: number[]): number => Math.max(...c.slice(0, n)) - Math.min(...c.slice(0, n));
    assert.ok(spread(smooth) < 0.1 * spread(plain));
    const mean = (c: number[]): number => c.slice(0, n).reduce((a, b) => a + b, 0) / n;
    assert.ok(Math.abs(mean(smooth) - 3) <= 1e-9);
  });

  it("refuses a sample count that is not a multiple of the control count", () => {
    assert.throws(() => projectPeriodicBSpline(sample(10, () => [0, 0]), 4), /10 samples are not a multiple of 4 control points/);
  });
});
