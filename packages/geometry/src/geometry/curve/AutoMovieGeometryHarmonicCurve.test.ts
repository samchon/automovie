import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryHarmonicCurve } from "./AutoMovieGeometryHarmonicCurve";

describe("AutoMovieGeometryHarmonicCurve", (): void => {
  test("computes harmonic width, projects uniform samples and evaluates positions and derivatives across scales", (): void => {
    assert.equal(AutoMovieGeometryHarmonicCurve.width(0), 1);
    assert.equal(AutoMovieGeometryHarmonicCurve.width(1), 3);
    assert.equal(AutoMovieGeometryHarmonicCurve.width(4), 9);

    for (const scale of [1e-2, 1, 1e2]) {
      const order: number = 2;
      // [x0, x1c, x1s, x2c, x2s, z0, z1c, z1s, z2c, z2s]
      const coeffs: readonly number[] = [
        1 * scale,
        2 * scale,
        -0.5 * scale,
        0.3 * scale,
        0.1 * scale,
        -2 * scale,
        0.2 * scale,
        1.5 * scale,
        -0.4 * scale,
        0.25 * scale,
      ];
      const n: number = 12;
      const samples: [number, number][] = [];
      for (let i: number = 0; i < n; ++i) {
        const [x, z] = AutoMovieGeometryHarmonicCurve.evaluate(
          coeffs,
          order,
          (2 * Math.PI * i) / n,
        );
        samples.push([x, z]);
      }

      const recovered: number[] = AutoMovieGeometryHarmonicCurve.project(samples, order);
      assert.equal(recovered.length, 2 * AutoMovieGeometryHarmonicCurve.width(order));
      const tol: number = 1e-11 * scale;
      for (let i: number = 0; i < coeffs.length; ++i)
        assert.ok(Math.abs(recovered[i]! - coeffs[i]!) <= tol);

      // Finite-difference check on derivative at arbitrary phase.
      const t: number = 0.73;
      const eps: number = 1e-6;
      const [, , dx, dz] = AutoMovieGeometryHarmonicCurve.evaluate(coeffs, order, t);
      const [xp, zp] = AutoMovieGeometryHarmonicCurve.evaluate(coeffs, order, t + eps);
      const [xm, zm] = AutoMovieGeometryHarmonicCurve.evaluate(coeffs, order, t - eps);
      assert.ok(Math.abs(dx - (xp - xm) / (2 * eps)) <= 1e-6 * scale);
      assert.ok(Math.abs(dz - (zp - zm) / (2 * eps)) <= 1e-6 * scale);
    }

    // Too few samples or invalid/NaN order throws.
    assert.throws(() => AutoMovieGeometryHarmonicCurve.project([[0, 0], [1, 0]], 1));
    assert.throws(() => AutoMovieGeometryHarmonicCurve.project([[0, 0], [1, 0]], -1));
    assert.throws(() => AutoMovieGeometryHarmonicCurve.project([[0, 0], [1, 0]], Number.NaN));
  });
});
