import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cosBinary64 } from "../../internal/binary64/binary64Operations";
import { AutoMovieGeometryNaturalSpline } from "./AutoMovieGeometryNaturalSpline";

describe("AutoMovieGeometryNaturalSpline", (): void => {
  test("the natural arch through three samples is (3x - x cubed) / 2 on its first interval", () => {
    const arch = AutoMovieGeometryNaturalSpline.create([0, 1, 2], [0, 1, 0]);
    assert.deepEqual([...arch.curvatures], [0, -3, 0]);
    for (const x of [0.5, 1.5]) {
      const [height, slope, curvature] = AutoMovieGeometryNaturalSpline.read(arch, x);
      assert.equal(height, 11 / 16);
      assert.equal(slope, x < 1 ? 9 / 8 : -9 / 8);
      assert.equal(curvature, -1.5);
    }
  });

  test("create, evaluate, derivative, read, and jerk match C2 natural cubic laws across scales and linear extrapolation", (): void => {
    for (const scale of [1e-3, 1, 1e3]) {
      const xs: readonly number[] = [0, 1, 3, 6].map((v) => v * scale);
      // Affine function y = 2x - 5*scale has zero curvature and zero jerk everywhere.
      const linYs: readonly number[] = xs.map((x) => 2 * x - 5 * scale);
      const lin = AutoMovieGeometryNaturalSpline.create(xs, linYs);
      assert.equal(lin.curvatures[0], 0);
      assert.equal(lin.curvatures[lin.curvatures.length - 1], 0);
      for (const c of lin.curvatures) assert.ok(Math.abs(c) <= 1e-12 / scale);
      for (const q of [-1, 0, 0.5, 1, 2.5, 6, 8].map((v) => v * scale)) {
        const expected: number = 2 * q - 5 * scale;
        assert.ok(Math.abs(AutoMovieGeometryNaturalSpline.evaluate(lin, q) - expected) <= 1e-11 * Math.max(1, scale));
        const [d1, d2] = AutoMovieGeometryNaturalSpline.derivative(lin, q);
        assert.ok(Math.abs(d1 - 2) <= 1e-11);
        assert.ok(Math.abs(d2) <= 1e-11 / scale);
        const [val, rd1, rd2] = AutoMovieGeometryNaturalSpline.read(lin, q);
        assert.ok(Math.abs(val - expected) <= 1e-11 * Math.max(1, scale));
        assert.ok(Math.abs(rd1 - d1) <= 1e-12);
        assert.ok(Math.abs(rd2 - d2) <= 1e-12 / scale);
        assert.ok(Math.abs(AutoMovieGeometryNaturalSpline.jerk(lin, q)) <= 1e-11 / (scale * scale));
      }

      // Curved data: exact knot interpolation, zero end curvatures, consistent read/derivative/jerk,
      // and straight-tangent continuation beyond both end knots.
      const ys: readonly number[] = [0, 2, -1, 4].map((v) => v * scale);
      const spline = AutoMovieGeometryNaturalSpline.create(xs, ys);
      assert.equal(spline.curvatures[0], 0);
      assert.equal(spline.curvatures[spline.curvatures.length - 1], 0);
      for (let i: number = 0; i < xs.length; ++i) {
        assert.ok(Math.abs(AutoMovieGeometryNaturalSpline.evaluate(spline, xs[i]!) - ys[i]!) <= 1e-12 * Math.max(1, scale));
      }
      const mid: number = 2 * scale;
      const [mv, md1, md2] = AutoMovieGeometryNaturalSpline.read(spline, mid);
      assert.ok(Math.abs(mv - AutoMovieGeometryNaturalSpline.evaluate(spline, mid)) <= 1e-12 * Math.max(1, scale));
      const [ed1, ed2] = AutoMovieGeometryNaturalSpline.derivative(spline, mid);
      assert.ok(Math.abs(md1 - ed1) <= 1e-12);
      assert.ok(Math.abs(md2 - ed2) <= 1e-12);
      const eps: number = 1e-5 * scale;
      const numJerk: number =
        (AutoMovieGeometryNaturalSpline.derivative(spline, mid + eps)[1] -
          AutoMovieGeometryNaturalSpline.derivative(spline, mid - eps)[1]) /
        (2 * eps);
      assert.ok(Math.abs(AutoMovieGeometryNaturalSpline.jerk(spline, mid) - numJerk) <= 1e-7 / scale);

      // Outside the end knots: second derivative and jerk are identically 0.
      assert.equal(AutoMovieGeometryNaturalSpline.derivative(spline, -2 * scale)[1], 0);
      assert.equal(AutoMovieGeometryNaturalSpline.derivative(spline, 9 * scale)[1], 0);
      assert.equal(AutoMovieGeometryNaturalSpline.jerk(spline, -2 * scale), 0);
      assert.equal(AutoMovieGeometryNaturalSpline.jerk(spline, 9 * scale), 0);
    }

    // Degenerate < 2 knot lists return zero curvatures as contracted.
    assert.deepEqual(AutoMovieGeometryNaturalSpline.create([5], [2]).curvatures, [0]);
  });

  test("periodic reproduces periodic cosine samples and wraps identically across +/-2pi", (): void => {
    const count: number = 16;
    const samples: number[] = Array.from({ length: count }, (_, j) =>
      3 + 2 * cosBinary64((2 * Math.PI * j) / count),
    );
    const fn = AutoMovieGeometryNaturalSpline.periodic(samples);
    for (let j: number = 0; j < count; ++j) {
      const psi: number = (2 * Math.PI * j) / count;
      assert.ok(Math.abs(fn(psi) - samples[j]!) < 1e-12);
      assert.ok(Math.abs(fn(psi + 2 * Math.PI) - fn(psi)) < 1e-12);
      assert.ok(Math.abs(fn(psi - 4 * Math.PI) - fn(psi)) < 1e-12);
    }
  });
});
