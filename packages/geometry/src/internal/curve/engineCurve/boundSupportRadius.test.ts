import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGenerateSupportCurve64 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "../../convex-hull/physical-hull/buildPhysicalHullFaces";
import { prepareReadPhysicalHullFacesPoint } from "../../convex-hull/physical-hull/prepareReadPhysicalHullFacesPoint";
import { boundSupportRadius } from "./boundSupportRadius";
import { generateSupportCurve64 } from "./generateSupportCurve64";

describe("boundSupportRadius", () => {
  test("terminates and rejects overflowing harmonic curvature bounds (WR-E1)", () => {
    const harmonics: IAutoMovieGenerateSupportCurve64.IHarmonic[] = Array.from(
      { length: 1001 },
      (_: unknown, n: number) => ({
        cosine: n === 0 ? 1e304 : n === 1000 ? 1e297 : 0,
        sine: 0,
      }),
    );
    assert.throws(
      () => boundSupportRadius(harmonics),
      /qualifications must remain finite/,
    );
  });

  test("bounds multi-harmonic curvature without re-reading harmonics per subdivision cell (NM16)", () => {
    let harmonicReads: number = 0;
    const count: number = 40;
    const harmonics: IAutoMovieGenerateSupportCurve64.IHarmonic[] = Array.from(
      { length: count },
      (_: unknown, n: number) => {
        const cosine: number =
          n === 0 ? 100 : n >= 2 ? 0.002 / (n * n) : 0;
        const sine: number = n >= 2 ? -0.001 / (n * n) : 0;
        return {
          get cosine(): number {
            harmonicReads += 1;
            return cosine;
          },
          get sine(): number {
            harmonicReads += 1;
            return sine;
          },
        };
      },
    );
    const lower: number = boundSupportRadius(harmonics);
    // Sum over n=2..39 of (n^2 - 1) * sqrt(0.002^2 + 0.001^2) / n^2 < 38 * 0.00224 < 0.09.
    assert.ok(lower > 99 && lower <= 100, `unexpected lower bound ${lower}`);
    // Pre-reading harmonics once during setup avoids reading them in every cell (16+ cells * 76 reads).
    assert.ok(
      harmonicReads <= 2 * count + 2,
      `expected <= ${2 * count + 2} harmonic property reads, got ${harmonicReads}`,
    );
  });

  test("normalizes extreme representable support harmonics and recovers exact distant face projections (#8099, #8170)", () => {
    // 1. generateSupportCurve64 normalizes by an exact binary64 power of two so r0=1e304, n=1000, c=1e297
    //    succeeds with 128 spans while direct boundSupportRadius preserves its WR-E1 throw guard above.
    const harmonics: IAutoMovieGenerateSupportCurve64.IHarmonic[] = Array.from(
      { length: 1001 },
      (_: unknown, n: number) => ({
        cosine: n === 0 ? 1e304 : n === 1000 ? 1e297 : 0,
        sine: 0,
      }),
    );
    const curve = generateSupportCurve64({
      name: "extreme-support",
      harmonics,
      spans: 128,
    });
    assert.equal(curve.curve.spans.length, 128);
    assert.ok(curve.analyticPerimeter < Infinity && curve.analyticPerimeter > 6e304);
    assert.ok(
      curve.minimumRadiusLowerEstimate > 0 &&
        curve.minimumRadiusLowerEstimate <= 1e304 - (1000 * 1000 - 1) * 1e297,
      `unexpected lower bound ${curve.minimumRadiusLowerEstimate}`,
    );
    assert.ok(curve.approximationErrorEstimate < Infinity && curve.approximationErrorEstimate > 0);

    // 2. Distant face projection on unit [0, 1]^3 recovers exact plane coordinate (1, 0.5, 0.5) at p=(1e200, 0.5, 0.5).
    const unitCube = buildPhysicalHullFaces([
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 1, y: 0, z: 1 },
      { x: 0, y: 1, z: 1 },
      { x: 1, y: 1, z: 1 },
    ]);
    const read = prepareReadPhysicalHullFacesPoint(unitCube, true);
    const far = read({ x: 1e200, y: 0.5, z: 0.5 });
    assert.equal(far.point.x, 1);
    assert.equal(far.point.y, 0.5);
    assert.equal(far.point.z, 0.5);
    assert.equal(far.normal.x, 1);
    assert.equal(far.normal.y, 0);
    assert.equal(far.normal.z, 0);
  });
});
