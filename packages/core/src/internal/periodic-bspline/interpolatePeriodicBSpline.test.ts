import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { PERIODIC_BSPLINE_KNOT_FILTER } from "./PERIODIC_BSPLINE_KNOT_FILTER";
import { evaluatePeriodicBSpline } from "./evaluatePeriodicBSpline";
import { interpolatePeriodicBSpline } from "./interpolatePeriodicBSpline";

describe("interpolatePeriodicBSpline", () => {
  it("centres the controls of a centred ellipse and reads knot i by the 1-4-1 rule", () => {
    const n: number = 8;
    const c: number[] = interpolatePeriodicBSpline(
      Array.from({ length: n }, (_, m: number): [number, number] => [3 * Math.cos((2 * Math.PI * m) / n), 2 * Math.sin((2 * Math.PI * m) / n)]),
    );
    assert.ok(Math.abs(c.slice(0, n).reduce((s: number, x: number): number => s + x, 0) / n) <= 1e-12);
    const knot = evaluatePeriodicBSpline(c, n, (2 * Math.PI * 3) / n);
    assert.ok(Math.abs(knot[0] - (c[2]! + 4 * c[3]! + c[4]!) / 6) <= 1e-12);
    assert.ok(Math.abs(knot[1] - (c[n + 2]! + 4 * c[n + 3]! + c[n + 4]!) / 6) <= 1e-12);
  });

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

  it("matches direct periodic knot-filter convolution bit-identically across ring sizes", () => {
    assert.deepEqual(interpolatePeriodicBSpline([]), []);
    for (const n of [4, 8, 16, 64, 96]) {
      const samples: [number, number][] = Array.from(
        { length: n },
        (_: unknown, m: number): [number, number] => {
          const phase: number = (2 * Math.PI * m) / n;
          return [
            2.5 * Math.cos(phase) - 0.4 * Math.sin(3 * phase),
            1.7 * Math.sin(phase) + 0.25 * Math.cos(2 * phase),
          ];
        },
      );
      const expected: number[] = new Array<number>(2 * n).fill(0);
      for (let m: number = 0; m < n; ++m) {
        const p: [number, number] = samples[m]!;
        for (
          let k: number = -PERIODIC_BSPLINE_KNOT_FILTER.length + 1;
          k < PERIODIC_BSPLINE_KNOT_FILTER.length;
          ++k
        ) {
          const j: number = (((m + k) % n) + n) % n;
          const w: number = PERIODIC_BSPLINE_KNOT_FILTER[Math.abs(k)]!;
          expected[j]! += w * p[0];
          expected[n + j]! += w * p[1];
        }
      }
      const actual: number[] = interpolatePeriodicBSpline(samples);
      assert.equal(actual.length, expected.length);
      for (let i: number = 0; i < expected.length; ++i)
        assert.ok(Object.is(actual[i], expected[i]), `n=${n} idx=${i}`);
    }
  });
});
