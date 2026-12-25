import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryPeriodicCubic } from "./AutoMovieGeometryPeriodicCubic";

describe("AutoMovieGeometryPeriodicCubic", (): void => {
  test("interpolates periodic samples across scales, wraps modulo 2pi and encloses its range outward", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const values: readonly number[] = [
        2 * scale,
        5 * scale,
        1 * scale,
        -3 * scale,
        0,
        4 * scale,
      ];
      const prepared = AutoMovieGeometryPeriodicCubic.create(values);
      const tol: number = 1e-11 * scale;
      const step: number = (2 * Math.PI) / values.length;

      for (let i: number = 0; i < values.length; ++i) {
        const psi: number = i * step;
        assert.ok(Math.abs(prepared.at(psi) - values[i]!) <= tol);
        assert.ok(Math.abs(prepared.at(psi + 2 * Math.PI) - values[i]!) <= tol);
        assert.ok(Math.abs(prepared.at(psi - 2 * Math.PI) - values[i]!) <= tol);
      }

      const [lo, hi]: readonly [number, number] = prepared.range();
      assert.ok(lo <= hi);
      for (let k: number = 0; k < 64; ++k) {
        const sample: number = prepared.at((k / 64) * 2 * Math.PI);
        assert.ok(sample >= lo && sample <= hi);
      }
    }

    // Fewer than three controls and nonfinite controls refuse range().
    assert.throws(
      () => AutoMovieGeometryPeriodicCubic.create([1, 2]).range(),
      /at least three/,
    );
    assert.throws(
      () => AutoMovieGeometryPeriodicCubic.create([1, Number.NaN, 3]).range(),
      /periodic cubic range unavailable/,
    );
  });
});
