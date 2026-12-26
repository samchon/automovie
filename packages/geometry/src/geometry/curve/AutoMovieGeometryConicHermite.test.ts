import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryConicFieldJet } from "./AutoMovieGeometryConicFieldJet";
import { AutoMovieGeometryConicHermite } from "./AutoMovieGeometryConicHermite";

describe("AutoMovieGeometryConicHermite", (): void => {
  test("creates and prepares G2 conic ends, evaluates jets/rays/points/radii across scales and refuses invalid inputs", (): void => {
    const ellipseShoulder: number = Math.SQRT2 - 1;
    const w: number = ellipseShoulder / (1 - ellipseShoulder);
    for (const scale of [1e-2, 1, 1e2]) {
      const a: number = 2 * scale;
      const b: number = 1.5 * scale;
      const ownCurvature: number = a / (2 * w * w * b * b);

      // Equal shared curvature needs no replacement patch -> null.
      const same = AutoMovieGeometryConicHermite.create(a, b, ellipseShoulder, ownCurvature);
      assert.equal(same.success, true);
      if (same.success) assert.equal(same.value, null);

      // Smaller shared curvature creates a convex G2 end patch.
      const shared: number = 0.5 * ownCurvature;
      const created = AutoMovieGeometryConicHermite.create(a, b, ellipseShoulder, shared);
      assert.equal(created.success, true);
      if (!created.success || created.value === null)
        throw new Error("Expected G2 patch");
      const patch = created.value;

      // prepare() in AD algebra matches create() primals.
      const adOps = AutoMovieGeometryConicFieldJet.AD;
      const adCreated = AutoMovieGeometryConicHermite.prepare(
        adOps,
        adOps.constant(a),
        adOps.constant(b),
        adOps.constant(ellipseShoulder),
        adOps.constant(shared),
      );
      assert.equal(adCreated.success, true);
      if (adCreated.success && adCreated.value !== null) {
        assert.equal(adCreated.value.extent[0], patch.extent);
        assert.equal(adCreated.value.angle, patch.angle);
      }

      // jet() matches exact start (a, 0) and end (a - deficit, height).
      const j0 = AutoMovieGeometryConicHermite.jet(patch, 0);
      const j1 = AutoMovieGeometryConicHermite.jet(patch, 1);
      assert.ok(Math.abs(j0[0] - a) <= 1e-12 * scale);
      assert.ok(Math.abs(j0[1]) <= 1e-12 * scale);
      assert.ok(Math.abs(j1[0] - (a - patch.deficit)) <= 1e-11 * scale);
      assert.ok(Math.abs(j1[1] - patch.height) <= 1e-11 * scale);

      // locate, point, radius, value agree at start, midpoint, and end.
      for (const share of [0, 0.5, 1]) {
        const angle: number = share * patch.angle;
        const ray = AutoMovieGeometryConicHermite.locate(patch, angle);
        const pt = AutoMovieGeometryConicHermite.point(patch, angle);
        const rad = AutoMovieGeometryConicHermite.radius(patch, angle);
        const val = AutoMovieGeometryConicHermite.value(patch, angle);
        assert.notEqual(ray, null);
        assert.notEqual(pt, null);
        assert.equal(val.success, true);
        if (ray !== null && pt !== null && val.success) {
          assert.deepEqual(pt, ray.point);
          assert.deepEqual(rad, ray.radial);
          assert.ok(Math.abs(val.value - rad[0]) <= 1e-12 * scale);
        }
      }

      // Out-of-range and NaN angles return null / failure / throw.
      for (const badAngle of [-0.1, patch.angle + 0.1, Number.NaN]) {
        assert.equal(AutoMovieGeometryConicHermite.locate(patch, badAngle), null);
        assert.equal(AutoMovieGeometryConicHermite.point(patch, badAngle), null);
        assert.equal(AutoMovieGeometryConicHermite.value(patch, badAngle).success, false);
        assert.throws(() => AutoMovieGeometryConicHermite.radius(patch, badAngle));
      }
    }

    // Invalid creation inputs (nonpositive, shoulder outside (0,1), shared > own, NaN) refuse cleanly.
    for (const [a, b, r, shared] of [
      [0, 1, 0.4, 0.5],
      [1, 1, 0, 0.5],
      [1, 1, 1, 0.5],
      [1, 1, Number.NaN, 0.5],
      [1, 1, Math.SQRT2 - 1, 2],
    ] as const) {
      const bad = AutoMovieGeometryConicHermite.create(a, b, r, shared);
      assert.equal(bad.success, false);
    }
  });
});
