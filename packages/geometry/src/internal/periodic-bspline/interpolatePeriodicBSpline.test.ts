import assert from "node:assert/strict";
import { describe, it } from "vitest";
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

  it("closes with an even first and second derivative and passes its samples across ring sizes", () => {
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
      const coefficients: number[] = interpolatePeriodicBSpline(samples);
      assert.equal(coefficients.length, 2 * n);
      const size: number = Math.max(...samples.flat().map(Math.abs));
      const at = (u: number): readonly number[] =>
        evaluatePeriodicBSpline(coefficients, n, (2 * Math.PI * u) / n);
      for (const [m, sample] of samples.entries())
        for (const axis of [0, 1])
          assert.ok(Math.abs(at(m)[axis]! - sample[axis]!) <= 1e-13 * size, `n=${n} sample ${m}`);
      // Four points of one cubic piece give its derivatives at its end exactly but for rounding.
      const slopes = (side: 1 | -1, axis: number): [number, number] => {
        const [a, b, c, d] = [0, 1, 2, 3].map((k: number): number =>
          at((n + (side * k) / 4) % n)[axis]!) as [number, number, number, number];
        return [side * 4 * ((-11 * a + 18 * b - 9 * c + 2 * d) / 6), 16 * (2 * a - 5 * b + 4 * c - d)];
      };
      for (const axis of [0, 1]) {
        const [before, after] = [slopes(-1, axis), slopes(1, axis)];
        assert.ok(Math.abs(before[0] - after[0]) <= 1e-11 * size, `n=${n} first derivative`);
        assert.ok(Math.abs(before[1] - after[1]) <= 1e-11 * size, `n=${n} second derivative`);
      }
    }
  });
});
