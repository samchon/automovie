import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewHermite } from "../loft/IAutoMovieViewHermite";
import { AutoMovieGeometryViewHermite } from "./AutoMovieGeometryViewHermite";

describe("AutoMovieGeometryViewHermite", (): void => {
  test("evaluates quintic spans, derivatives, third derivatives, linear extensions and interior critical points across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      // Exact cubic y(t) = scale * (t^3 - 1.5*t^2 + 0.5*t) on [0, 2*scale] in u = x/(2*scale)
      // Derivative dy/dt = scale * (3*t^2 - 3*t + 0.5) has two roots inside (0, 1).
      const h: number = 2 * scale;
      const c1: number = 0.5 * scale;
      const c2: number = -1.5 * scale;
      const c3: number = 1.0 * scale;
      const curve: IAutoMovieViewHermite.ICurve = {
        xs: [0, h],
        ys: [0, 0],
        first: [c1 / h, (c1 + 2 * c2 + 3 * c3) / h],
        second: [(2 * c2) / (h * h), (2 * c2 + 6 * c3) / (h * h)],
        coefficients: [[c1, c2, c3, 0, 0]],
      };
      const tol: number = 1e-11 * Math.max(1, scale);

      for (const frac of [0, 0.25, 0.6, 1]) {
        const x: number = frac * h;
        const expectedY: number =
          frac * (c1 + frac * (c2 + frac * c3));
        const expectedD1: number =
          (c1 + frac * (2 * c2 + frac * 3 * c3)) / h;
        const expectedD2: number =
          (2 * c2 + frac * 6 * c3) / (h * h);
        const expectedD3: number = (6 * c3) / (h * h * h);

        assert.ok(Math.abs(AutoMovieGeometryViewHermite.value(curve, x) - expectedY) <= tol);
        const [d1, d2] = AutoMovieGeometryViewHermite.derivative(curve, x);
        assert.ok(Math.abs(d1 - expectedD1) <= tol / Math.min(1, scale));
        assert.ok(Math.abs(d2 - expectedD2) <= tol / Math.min(1, scale * scale));

        const r3 = AutoMovieGeometryViewHermite.read(curve, x);
        assert.ok(Math.abs(r3[0] - expectedY) <= tol);
        assert.ok(Math.abs(r3[1] - expectedD1) <= tol / Math.min(1, scale));

        const r4 = AutoMovieGeometryViewHermite.readThroughThird(curve, x);
        assert.ok(Math.abs(r4[3] - expectedD3) <= 1e-8 / Math.min(1, scale * scale * scale));
      }

      // Linear extension outside knot span has constant slope and zero 2nd/3rd derivatives.
      const beforeX: number = -0.5 * h;
      const afterX: number = 1.5 * h;
      assert.ok(
        Math.abs(
          AutoMovieGeometryViewHermite.value(curve, beforeX) -
            (0 + beforeX * curve.first[0]!),
        ) <= tol,
      );
      assert.deepEqual(AutoMovieGeometryViewHermite.derivative(curve, beforeX), [
        curve.first[0]!,
        0,
      ]);
      assert.equal(AutoMovieGeometryViewHermite.readThroughThird(curve, afterX)[3], 0);

      // Critical points in (0, h): roots of 3*t^2 - 3*t + 0.5 = 0 -> (3 +/- sqrt(3)) / 6.
      const crits: number[] = AutoMovieGeometryViewHermite.critical(curve);
      assert.equal(crits.length, 2);
      const rLow: number = ((3 - Math.sqrt(3)) / 6) * h;
      const rHigh: number = ((3 + Math.sqrt(3)) / 6) * h;
      assert.ok(Math.abs(crits[0]! - rLow) <= 1e-11 * h);
      assert.ok(Math.abs(crits[1]! - rHigh) <= 1e-11 * h);
    }

    // Degenerate single-knot curve throws on read/readThroughThird; flat/NaN spans yield no critical points.
    const emptyCurve: IAutoMovieViewHermite.ICurve = {
      xs: [0],
      ys: [1],
      first: [0],
      second: [0],
      coefficients: [],
    };
    assert.throws(() => AutoMovieGeometryViewHermite.read(emptyCurve, 0));
    assert.throws(() => AutoMovieGeometryViewHermite.readThroughThird(emptyCurve, 0));
    assert.deepEqual(
      AutoMovieGeometryViewHermite.critical({
        xs: [0, 1],
        ys: [1, 1],
        first: [0, 0],
        second: [0, 0],
        coefficients: [[0, 0, 0, 0, 0]],
      }),
      [],
    );
    assert.deepEqual(
      AutoMovieGeometryViewHermite.critical({
        xs: [0, 1],
        ys: [1, 1],
        first: [0, 0],
        second: [0, 0],
        coefficients: [[Number.NaN, 1, 0, 0, 0]],
      }),
      [],
    );
  });
});
