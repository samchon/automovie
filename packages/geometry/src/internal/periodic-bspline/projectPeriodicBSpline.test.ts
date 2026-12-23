import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { evaluatePeriodicBSpline } from "./evaluatePeriodicBSpline";
import { interpolatePeriodicBSpline } from "./interpolatePeriodicBSpline";
import { projectPeriodicBSpline } from "./projectPeriodicBSpline";

describe("projectPeriodicBSpline", () => {
  it("halves the harmonic at the cutoff exactly and keeps a zero mean under the penalty", () => {
    // Three cycles over 32 samples projected on 8 controls with cutoff 3.
    const wave: [number, number][] = Array.from({ length: 32 }, (_, m: number): [number, number] => [Math.cos((3 * 2 * Math.PI * m) / 32), 0]);
    const plain: number[] = projectPeriodicBSpline(wave, 8);
    const halved: number[] = projectPeriodicBSpline(wave, 8, 3);
    assert.ok(plain.some((x: number): boolean => Math.abs(x) > 0.1));
    plain.forEach((x: number, k: number): void => assert.ok(Math.abs(halved[k]! - x / 2) <= 1e-9, `control ${k}`));
    const ellipse: [number, number][] = Array.from({ length: 32 }, (_, m: number): [number, number] => [
      3 * Math.cos((2 * Math.PI * m) / 32),
      2 * Math.sin((2 * Math.PI * m) / 32),
    ]);
    const smooth: number[] = projectPeriodicBSpline(ellipse, 8, 2);
    assert.ok(Math.abs(smooth.slice(0, 8).reduce((s: number, x: number): number => s + x, 0) / 8) <= 1e-9);
  });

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
    for (const cutoff of [0, -1, 4.5, NaN])
      assert.throws(() => projectPeriodicBSpline(sample(32, () => [0, 0]), 8, cutoff), /cycles is not above 0 and within the 4/);
    // One cycle a section keeps half of a circle, which plain fitting keeps whole.
    const circle: number[] = projectPeriodicBSpline(sample(32, (t) => [Math.cos(t), Math.sin(t)]), 8);
    const half: number[] = projectPeriodicBSpline(sample(32, (t) => [Math.cos(t), Math.sin(t)]), 8, 1);
    half.forEach((value, i) => assert.ok(Math.abs(value - circle[i]! / 2) < 1e-12));
  });
});
