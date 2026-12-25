import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryConicFieldJet } from "./AutoMovieGeometryConicFieldJet";
import { AutoMovieGeometryViewConic } from "./AutoMovieGeometryViewConic";

describe("AutoMovieGeometryViewConic", (): void => {
  test("creates, evaluates, samples and projects periodic four-quarter conics across scales and refuses invalid curves/phases", (): void => {
    const E: number = Math.SQRT2 - 1;
    const w: number = E / (1 - E);
    for (const scale of [1e-2, 1, 1e2]) {
      const a: number = 2 * scale;
      const b: number = scale;
      const ka: number = a / (2 * w * w * b * b);
      const kb: number = b / (2 * w * w * a * a);
      // Reduced curvature at guide 0 forces a G2 Hermite end patch while keeping guides 1..3 exact.
      const curve = AutoMovieGeometryViewConic.create(
        [a, b, a, b],
        [E, E, E, E],
        [0.5 * ka, kb, ka, kb],
      );
      assert.equal(curve.failure, null);
      assert.equal(curve.quarters.length, 4);

      // primal() projects an identical numeric curve without error.
      const projected = AutoMovieGeometryViewConic.primal(
        AutoMovieGeometryConicFieldJet.NUMBER,
        curve,
      );
      assert.equal(projected.failure, null);
      assert.equal(projected.quarters.length, 4);

      const tol: number = 1e-11 * scale;
      for (const phi of [0, 1e-5, 0.4, Math.PI / 2, Math.PI, -0.4, 2 * Math.PI + 0.4]) {
        const ray = AutoMovieGeometryViewConic.read(curve, phi);
        const pt = AutoMovieGeometryViewConic.point(curve, phi);
        const rad = AutoMovieGeometryViewConic.radius(curve, phi);
        const val = AutoMovieGeometryViewConic.value(curve, phi);
        assert.notEqual(ray, null);
        assert.notEqual(pt, null);
        assert.equal(val.success, true);
        if (ray !== null && pt !== null && val.success) {
          assert.equal(pt.quarter, ray.quarter);
          assert.deepEqual(pt.point, ray.point);
          assert.ok(Math.abs(rad[0] - ray.radial[0]) <= tol);
          assert.ok(Math.abs(val.value - rad[0]) <= tol);
        }
      }

      // Periodicity across +/-2pi.
      const rBase = AutoMovieGeometryViewConic.radius(curve, 0.4);
      const rShift = AutoMovieGeometryViewConic.radius(curve, 0.4 + 2 * Math.PI);
      assert.ok(Math.abs(rBase[0] - rShift[0]) <= tol);

      // samples() returns strictly increasing angles inside [0, 2pi).
      const sampled = AutoMovieGeometryViewConic.samples(curve);
      assert.ok(sampled.length >= 4);
      for (let i: number = 1; i < sampled.length; ++i)
        assert.ok(sampled[i]!.angle > sampled[i - 1]!.angle);

      // Non-finite phase refuses cleanly instead of indexing undefined quarter.
      for (const badPhi of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
        assert.equal(AutoMovieGeometryViewConic.read(curve, badPhi), null);
        assert.equal(AutoMovieGeometryViewConic.point(curve, badPhi), null);
        assert.equal(AutoMovieGeometryViewConic.value(curve, badPhi).success, false);
        assert.throws(() => AutoMovieGeometryViewConic.radius(curve, badPhi));
      }
    }

    // Invalid creation inputs produce a failed curve whose readers return null / [] / failure / throw.
    const failed = AutoMovieGeometryViewConic.create([1, 0, 1, 1], [E, E, E, E], [1, 1, 1, 1]);
    assert.notEqual(failed.failure, null);
    assert.equal(AutoMovieGeometryViewConic.read(failed, 0), null);
    assert.equal(AutoMovieGeometryViewConic.point(failed, 0), null);
    assert.equal(AutoMovieGeometryViewConic.value(failed, 0).success, false);
    assert.deepEqual(AutoMovieGeometryViewConic.samples(failed), []);
    assert.throws(() => AutoMovieGeometryViewConic.radius(failed, 0));
  });
});
