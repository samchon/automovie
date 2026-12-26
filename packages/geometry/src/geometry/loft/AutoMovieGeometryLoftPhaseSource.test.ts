import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryConicFieldJet } from "../curve/AutoMovieGeometryConicFieldJet";
import { AutoMovieGeometryConicPreparation } from "../curve/AutoMovieGeometryConicPreparation";
import { AutoMovieGeometryViewConic } from "../curve/AutoMovieGeometryViewConic";
import { AutoMovieGeometryLoftPhaseSource } from "./AutoMovieGeometryLoftPhaseSource";
import type { IAutoMovieViewConic } from "./IAutoMovieViewConic";

const CIRCLE_SHOULDER: number = Math.SQRT2 - 1;

function makeCircle(radius: number): IAutoMovieViewConic.ICurve {
  const extents: readonly [number, number, number, number] = [radius, radius, radius, radius];
  const shoulders: readonly [number, number, number, number] = [
    CIRCLE_SHOULDER,
    CIRCLE_SHOULDER,
    CIRCLE_SHOULDER,
    CIRCLE_SHOULDER,
  ];
  return AutoMovieGeometryViewConic.create(
    extents,
    shoulders,
    AutoMovieGeometryConicPreparation.curvatures(
      AutoMovieGeometryConicFieldJet.NUMBER,
      extents,
      shoulders,
    ),
  );
}

describe("AutoMovieGeometryLoftPhaseSource", (): void => {
  test("prepares cardinal station weights and evaluates native polar points and 2-jets across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const prepared = AutoMovieGeometryLoftPhaseSource.prepare(
        [0, scale, 2 * scale],
        [makeCircle(2 * scale), makeCircle(4 * scale), makeCircle(6 * scale)],
      );
      assert.equal(prepared.success, true);
      if (!prepared.success) continue;

      const mid = AutoMovieGeometryLoftPhaseSource.station(prepared.value, scale);
      const pt = AutoMovieGeometryLoftPhaseSource.point(mid, 0);
      assert.ok(Math.abs(pt[0] - 4 * scale) <= 1e-10 * scale);
      assert.ok(Math.abs(pt[1]) <= 1e-10 * scale);

      const j = AutoMovieGeometryLoftPhaseSource.jet(mid, 0);
      assert.equal(j.length, 3);
      assert.ok(Math.abs(j[0]![0]! - 4 * scale) <= 1e-10 * scale);
      assert.ok(Math.abs(j[0]![3]! - 4 * scale) <= 1e-10 * scale);
      assert.ok(Math.abs(j[0]![4]! + 4 * scale) <= 1e-10 * scale);
      // Linear radius ramp dr/dy = 2 across [0, 2*scale]
      assert.ok(Math.abs(j[1]![0]! - 2) <= 1e-10);

      // Chain-rule reparameterization scales first/second station rows
      const scaled = AutoMovieGeometryLoftPhaseSource.station(prepared.value, scale, [3, 0]);
      const jScaled = AutoMovieGeometryLoftPhaseSource.jet(scaled, 0);
      assert.ok(Math.abs(jScaled[1]![0]! - 6) <= 1e-10);
    }

    // Refusals: < 2 coordinates, non-increasing coordinates, a station before or past the domain, malformed station
    const tooFew = AutoMovieGeometryLoftPhaseSource.prepare([0], [makeCircle(1)]);
    assert.equal(tooFew.success, false);
    const badOrder = AutoMovieGeometryLoftPhaseSource.prepare([1, 1], [makeCircle(1), makeCircle(2)]);
    assert.equal(badOrder.success, false);

    const ok = AutoMovieGeometryLoftPhaseSource.prepare([0, 1], [makeCircle(1), makeCircle(2)]);
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.throws(() => AutoMovieGeometryLoftPhaseSource.station(ok.value, -0.5));
      assert.throws(() => AutoMovieGeometryLoftPhaseSource.station(ok.value, 1.5));
      const st = AutoMovieGeometryLoftPhaseSource.station(ok.value, 0.5);
      assert.throws(() =>
        AutoMovieGeometryLoftPhaseSource.point({ ...st, weights: [[1, 0]] }, 0),
      );
      assert.throws(() =>
        AutoMovieGeometryLoftPhaseSource.jet({ ...st, weights: [[1, 0]] }, 0),
      );
    }
  });
});
