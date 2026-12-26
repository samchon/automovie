import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySplineCurve } from "./AutoMovieGeometrySplineCurve";

describe("AutoMovieGeometrySplineCurve", (): void => {
  test("interpolates, projects and evaluates periodic cubic B-spline positions and jets across scales", (): void => {
    assert.equal(AutoMovieGeometrySplineCurve.width(8), 8);
    assert.deepEqual(AutoMovieGeometrySplineCurve.interpolate([]), []);

    for (const scale of [1e-2, 1, 1e2]) {
      const n: number = 12;
      const samples: [number, number][] = [];
      for (let m: number = 0; m < n; ++m) {
        const angle: number = (2 * Math.PI * m) / n;
        // Exact polygon/diamond periodic wave without host transcendentals:
        const q: number = (m % 4) - 1.5;
        const x: number = (2 + 0.3 * q) * scale * (m < n / 2 ? 1 : -1);
        const z: number = (1.5 - 0.2 * (m % 3)) * scale * (angle < Math.PI ? 1 : -1);
        samples.push([x, z]);
      }

      const controls: number[] = AutoMovieGeometrySplineCurve.interpolate(samples);
      assert.equal(controls.length, 2 * AutoMovieGeometrySplineCurve.width(n));
      const tol: number = 1e-11 * scale;

      for (let m: number = 0; m < n; ++m) {
        const phi: number = (2 * Math.PI * m) / n;
        const [x, z, dx, dz] = AutoMovieGeometrySplineCurve.evaluate(controls, n, phi);
        assert.ok(Math.abs(x - samples[m]![0]) <= tol);
        assert.ok(Math.abs(z - samples[m]![1]) <= tol);
        const jet = AutoMovieGeometrySplineCurve.jet(controls, n, phi);
        assert.ok(Math.abs(jet[0] - x) <= tol);
        assert.ok(Math.abs(jet[1] - z) <= tol);
        assert.ok(Math.abs(jet[2] - dx) <= tol);
        assert.ok(Math.abs(jet[3] - dz) <= tol);
      }

      // Periodicity across +/-2pi and finite-difference check on 1st & 2nd derivatives.
      const t: number = 0.85;
      const eps: number = 1e-6;
      const j0 = AutoMovieGeometrySplineCurve.jet(controls, n, t);
      const jWrap = AutoMovieGeometrySplineCurve.jet(controls, n, t + 2 * Math.PI);
      for (let k: number = 0; k < 6; ++k)
        assert.ok(Math.abs(j0[k]! - jWrap[k]!) <= 1e-9 * scale);
      const jp = AutoMovieGeometrySplineCurve.evaluate(controls, n, t + eps);
      const jm = AutoMovieGeometrySplineCurve.evaluate(controls, n, t - eps);
      assert.ok(Math.abs(j0[2] - (jp[0] - jm[0]) / (2 * eps)) <= 1e-5 * scale);
      assert.ok(Math.abs(j0[4] - (jp[2] - jm[2]) / (2 * eps)) <= 1e-4 * scale);

      // project() with exact multiple samples and with P-spline cutoff.
      const dense: [number, number][] = [];
      for (let m: number = 0; m < 2 * n; ++m) {
        const [x, z] = AutoMovieGeometrySplineCurve.evaluate(
          controls,
          n,
          (2 * Math.PI * m) / (2 * n),
        );
        dense.push([x, z]);
      }
      const projected: number[] = AutoMovieGeometrySplineCurve.project(dense, n);
      for (let i: number = 0; i < controls.length; ++i)
        assert.ok(Math.abs(projected[i]! - controls[i]!) <= 1e-9 * scale);

      const smoothed: number[] = AutoMovieGeometrySplineCurve.project(dense, n, 3);
      assert.equal(smoothed.length, 2 * n);
    }

    // Non-multiple sample count or out-of-range/NaN cutoff throws.
    assert.throws(() => AutoMovieGeometrySplineCurve.project([[0, 0], [1, 0], [0, 1]], 4));
    assert.throws(() =>
      AutoMovieGeometrySplineCurve.project(
        [[0, 0], [1, 0], [1, 1], [0, 1]],
        4,
        0,
      ),
    );
    assert.throws(() =>
      AutoMovieGeometrySplineCurve.project(
        [[0, 0], [1, 0], [1, 1], [0, 1]],
        4,
        3,
      ),
    );
    assert.throws(() =>
      AutoMovieGeometrySplineCurve.project(
        [[0, 0], [1, 0], [1, 1], [0, 1]],
        4,
        Number.NaN,
      ),
    );
  });
});
