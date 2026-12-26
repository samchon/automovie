import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryConicArc } from "./AutoMovieGeometryConicArc";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";

describe("AutoMovieGeometryConicArc", (): void => {
  test("evaluates exact quarter circles and ellipses across scales with consistent polar jets", (): void => {
    // A quarter ellipse has rational middle weight w = sqrt(1/2) => r = w / (1 + w).
    const rEllipse: number = Math.SQRT1_2 / (1 + Math.SQRT1_2);

    for (const scale of [1e-2, 1, 1e2]) {
      const R: number = 2.5 * scale;
      // Exact quarter circle: curvature == 1/R, radius == R, dr/dphi == 0, d2r/dphi2 == 0.
      assert.ok(
        Math.abs(AutoMovieGeometryConicArc.curvature(R, R, rEllipse) - 1 / R) <=
          1e-11 / scale,
      );

      for (const phi of [0, Math.PI / 6, Math.PI / 4, Math.PI / 3, Math.PI / 2]) {
        const t: number = AutoMovieGeometryConicArc.parameter(R, R, rEllipse, phi);
        assert.ok(t >= 0 && t <= 1);

        const ray = AutoMovieGeometryConicArc.locate(R, R, rEllipse, phi);
        assert.ok(ray !== null);
        assert.ok(Math.abs(ray.radial[0] - R) <= 1e-11 * scale);
        assert.ok(Math.abs(ray.radial[1]) <= 1e-11 * scale);
        assert.ok(Math.abs(ray.radial[2]) <= 1e-10 * scale);

        const rad = AutoMovieGeometryConicArc.radius(R, R, rEllipse, phi);
        assert.deepEqual(rad, ray.radial);

        const pt = AutoMovieGeometryConicArc.point(R, R, rEllipse, phi);
        assert.ok(pt !== null);
        assert.ok(
          Math.abs(pt[0] - R * AutoMovieGeometryMath.cos(phi)) <= 1e-11 * scale,
        );
        assert.ok(
          Math.abs(pt[1] - R * AutoMovieGeometryMath.sin(phi)) <= 1e-11 * scale,
        );

        const val = AutoMovieGeometryConicArc.value(R, R, rEllipse, phi);
        assert.equal(val.success, true);
        if (val.success) assert.ok(Math.abs(val.value - R) <= 1e-11 * scale);
      }

      // Guide & speed on an anisotropic quarter ellipse (a = 3*scale, b = 1.5*scale)
      const a: number = 3 * scale;
      const b: number = 1.5 * scale;
      const g0 = AutoMovieGeometryConicArc.guide(a, b, rEllipse, 0, 0.25);
      assert.equal(g0.angle, 0.25);
      assert.equal(g0.value, a);
      assert.equal(g0.slope, 0);
      const gMid = AutoMovieGeometryConicArc.guide(a, b, rEllipse, 0.5, 0);
      assert.ok(gMid.value > b && gMid.value < a);
      const spd: number = AutoMovieGeometryConicArc.speed(a, b, rEllipse, 0.5);
      assert.ok(spd > 0 && Number.isFinite(spd));
    }

    // Cartesian-to-polar chain rule on unit circle c(t) = (cos t, sin t) at t = 0:
    // (x, y, x', y', x'', y'') = (1, 0, 0, 1, -1, 0) => [r=1, dr/dphi=0, d2r/dphi2=0].
    const pJet = AutoMovieGeometryConicArc.polar([1, 0, 0, 1, -1, 0]);
    assert.ok(pJet !== null);
    assert.ok(Math.abs(pJet[0] - 1) <= 1e-12);
    assert.ok(Math.abs(pJet[1]) <= 1e-12);
    assert.ok(Math.abs(pJet[2]) <= 1e-12);

    // No-value / refusal behavior
    assert.equal(AutoMovieGeometryConicArc.polar([0, 0, 1, 0, 0, 0]), null);
    assert.equal(AutoMovieGeometryConicArc.polar([1, 0, 1, 0, 0, 0]), null);
    for (const badPhi of [-0.01, Math.PI / 2 + 0.01, Number.NaN]) {
      assert.equal(AutoMovieGeometryConicArc.locate(2, 1, rEllipse, badPhi), null);
      assert.equal(AutoMovieGeometryConicArc.point(2, 1, rEllipse, badPhi), null);
      assert.equal(AutoMovieGeometryConicArc.value(2, 1, rEllipse, badPhi).success, false);
      assert.throws(() => AutoMovieGeometryConicArc.radius(2, 1, rEllipse, badPhi));
    }
  });
});
