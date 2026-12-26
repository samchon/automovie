import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryConicFieldJet } from "./AutoMovieGeometryConicFieldJet";
import { AutoMovieGeometryConicPreparation } from "./AutoMovieGeometryConicPreparation";
import type { IAutoMovieConicFieldJet } from "./IAutoMovieConicFieldJet";

describe("AutoMovieGeometryConicPreparation", (): void => {
  test("prepares guide curvatures, generic quarters, G2 ends and station/phase AD sources across scales", (): void => {
    const num = AutoMovieGeometryConicFieldJet.NUMBER;
    const ad = AutoMovieGeometryConicFieldJet.AD;
    const E: number = Math.SQRT2 - 1;
    const w: number = E / (1 - E);

    for (const scale of [1e-2, 1, 1e2]) {
      const extents: readonly number[] = [2 * scale, 1 * scale, 1.5 * scale, 1.2 * scale];
      const shoulders: readonly number[] = [E, 0.35, E, 0.45];
      const shared = AutoMovieGeometryConicPreparation.curvatures(num, extents, shoulders);
      assert.equal(shared.length, 4);
      for (const k of shared) assert.ok(k > 0);

      const geom = AutoMovieGeometryConicPreparation.geometry(num, extents, shoulders, shared);
      assert.equal(geom.failure, null);
      assert.equal(geom.quarters.length, 4);

      // end(): equal shared curvature -> null; smaller curvature -> convex G2 patch; invalid -> failure.
      const own: number = extents[0]! / (2 * w * w * extents[1]! * extents[1]!);
      const same = AutoMovieGeometryConicPreparation.end(num, extents[0]!, extents[1]!, E, own, own);
      assert.equal(same.success, true);
      if (same.success) assert.equal(same.value, null);

      const patched = AutoMovieGeometryConicPreparation.end(num, extents[0]!, extents[1]!, E, 0.5 * own, own);
      assert.equal(patched.success, true);
      if (patched.success) assert.notEqual(patched.value, null);

      // A shoulder of one would be the corner itself.
      const invalidEnd = AutoMovieGeometryConicPreparation.end(num, extents[0]!, extents[1]!, 1, 0.5 * own, own);
      assert.equal(invalidEnd.success, false);

      // source() station-only fast path vs phase-varying general AD path match primals.
      const stationExtents: readonly IAutoMovieConicFieldJet.IJet[] = extents.map(
        (v: number): IAutoMovieConicFieldJet.IJet =>
          AutoMovieGeometryConicFieldJet.fromStation([v, 0.1, 0.01]),
      );
      const stationShoulders: readonly IAutoMovieConicFieldJet.IJet[] = shoulders.map(
        (r: number): IAutoMovieConicFieldJet.IJet =>
          AutoMovieGeometryConicFieldJet.fromStation([r, 0, 0]),
      );
      const stationCurve = AutoMovieGeometryConicPreparation.source(
        stationExtents,
        stationShoulders,
      );
      assert.equal(stationCurve.failure, null);
      assert.equal(stationCurve.quarters.length, 4);

      const phaseExtents: readonly IAutoMovieConicFieldJet.IJet[] = extents.map(
        (v: number): IAutoMovieConicFieldJet.IJet => [v, 0.1, 0.05, 0.01, 0, 0],
      );
      const phaseCurve = AutoMovieGeometryConicPreparation.source(
        phaseExtents,
        stationShoulders,
      );
      assert.equal(phaseCurve.failure, null);
      for (let q: number = 0; q < 4; ++q)
        assert.ok(
          Math.abs(
            stationCurve.quarters[q]!.curvatures[0][0] -
              phaseCurve.quarters[q]!.curvatures[0][0],
          ) <= 1e-12 / scale,
        );

      // Verify generic AD geometry preparation too.
      const adCurv = AutoMovieGeometryConicPreparation.curvatures(ad, phaseExtents, stationShoulders);
      const adGeom = AutoMovieGeometryConicPreparation.geometry(ad, phaseExtents, stationShoulders, adCurv);
      assert.equal(adGeom.failure, null);
    }

    // Invalid inputs to geometry() and source() report failure.
    const badGeom = AutoMovieGeometryConicPreparation.geometry(num, [1, 0, 1, 1], [E, E, E, E], [1, 1, 1, 1]);
    assert.notEqual(badGeom.failure, null);
    const badSource = AutoMovieGeometryConicPreparation.source(
      [
        AutoMovieGeometryConicFieldJet.fromStation([0, 0, 0]),
        AutoMovieGeometryConicFieldJet.fromStation([1, 0, 0]),
        AutoMovieGeometryConicFieldJet.fromStation([1, 0, 0]),
        AutoMovieGeometryConicFieldJet.fromStation([1, 0, 0]),
      ],
      [
        AutoMovieGeometryConicFieldJet.fromStation([E, 0, 0]),
        AutoMovieGeometryConicFieldJet.fromStation([E, 0, 0]),
        AutoMovieGeometryConicFieldJet.fromStation([E, 0, 0]),
        AutoMovieGeometryConicFieldJet.fromStation([E, 0, 0]),
      ],
    );
    assert.notEqual(badSource.failure, null);
  });
});
