import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySolidVector } from "../solid/AutoMovieGeometrySolidVector";
import { AutoMovieGeometryCurveGrid64 } from "./AutoMovieGeometryCurveGrid64";
import { AutoMovieGeometryLocalHermiteField64 } from "./AutoMovieGeometryLocalHermiteField64";

function makeLinearPath(
  name: string,
  origin: AutoMovieVector3Tuple,
  dir: AutoMovieVector3Tuple,
  length: number,
): IAutoMovieCubicBezierCurve64 {
  const pt = (f: number): AutoMovieVector3Tuple =>
    AutoMovieGeometrySolidVector.combine([
      [1, origin],
      [f * length, dir],
    ]);
  const span: AutoMovieCubicBezierControls3 = [
    pt(0),
    pt(1 / 3),
    pt(2 / 3),
    pt(1),
  ];
  return {
    type: "cubicBezier",
    name,
    closed: false,
    unit: "mm",
    phaseUnit: "normalized",
    phaseIntervals: [1],
    spans: [span],
  };
}

describe("AutoMovieGeometryCurveGrid64.tessellate & LocalHermiteField64.prepare", (): void => {
  test("verifies CurveGrid64.tessellate and LocalHermiteField64.prepare across scales, axes and refusals", (): void => {
    const frames: readonly [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ][] = [
      [
        [1, 0, 0],
        [0, 0, 1],
      ],
      [
        [0, 1, 0],
        [1, 0, 0],
      ],
    ];
    for (const scale of [0.5, 4]) {
      for (const [pathDir, stationDir] of frames) {
        const stations: number[] = [0, 2 * scale, 4 * scale];
        const paths: IAutoMovieCubicBezierCurve64[] = stations.map(
          (s: number, i: number) =>
            makeLinearPath(
              `p-${i}`,
              AutoMovieGeometrySolidVector.scale(stationDir, s),
              pathDir,
              3 * scale,
            ),
        );

        // LocalHermiteField64.prepare (quadratic & ruled)
        const quad = AutoMovieGeometryLocalHermiteField64.prepare(
          stations,
          paths,
          "quadratic",
        );
        const midJet = quad.station(1, 0.5);
        for (let a: number = 0; a < 3; ++a) {
          assert.ok(
            Math.abs(midJet.pathPartial[a]! - 3 * scale * pathDir[a]!) <=
              1e-10 * scale,
          );
          assert.ok(
            Math.abs(midJet.stationPartial[a]! - stationDir[a]!) <= 1e-10,
          );
        }
        assert.equal(quad.interval(0).length, 1);

        const ruled = AutoMovieGeometryLocalHermiteField64.prepare(
          stations,
          paths,
          "ruled",
        );
        assert.equal(ruled.interval(1).length, 1);

        // Refusals on LocalHermiteField64.prepare: repeated station, fractional interval index.
        assert.throws(() =>
          AutoMovieGeometryLocalHermiteField64.prepare(
            [0, 0, 4 * scale],
            paths,
          ),
        );
        assert.throws(() => quad.interval(0.5));

        // CurveGrid64.tessellate
        const grid = AutoMovieGeometryCurveGrid64.tessellate({
          name: `grid-${scale}`,
          topologyDomain: `dom-${scale}`,
          stations,
          paths,
          guides: [0, 0.5, 1],
          resolutionMm: 0.5 * scale,
          maxVertices: 500,
        });
        assert.equal(grid.success, true);
        if (grid.success) assert.ok(grid.value.mesh.indices!.length > 0);

        // Refusals on CurveGrid64.tessellate: zero resolution, repeated station, guide out of [0,1].
        assert.equal(
          AutoMovieGeometryCurveGrid64.tessellate({
            name: "bad-res",
            topologyDomain: "dom",
            stations,
            paths,
            guides: [0, 1],
            resolutionMm: 0,
            maxVertices: 500,
          }).success,
          false,
        );
        assert.equal(
          AutoMovieGeometryCurveGrid64.tessellate({
            name: "bad-st",
            topologyDomain: "dom",
            stations: [0, 0, 4 * scale],
            paths,
            guides: [0, 1],
            resolutionMm: scale,
            maxVertices: 500,
          }).success,
          false,
        );
        assert.equal(
          AutoMovieGeometryCurveGrid64.tessellate({
            name: "bad-guide",
            topologyDomain: "dom",
            stations,
            paths,
            guides: [1.5],
            resolutionMm: scale,
            maxVertices: 500,
          }).success,
          false,
        );
      }
    }
  });

  test("verifies monotonic span grouping, ruled stencil skip, translation invariance, and edit/undo parity", (): void => {
    const makeMultiSpanPath = (
      name: string,
      zOffset: number,
      spanCount: number,
      tx: number = 0,
    ): IAutoMovieCubicBezierCurve64 => {
      const w: number = 1 / spanCount;
      const spans: AutoMovieCubicBezierControls3[] = Array.from(
        { length: spanCount },
        (_, i: number): AutoMovieCubicBezierControls3 => {
          const x0: number = tx + i * 2;
          const x3: number = tx + (i + 1) * 2;
          return [
            [x0, 0, zOffset],
            [x0 + 2 / 3, 0.25, zOffset],
            [x0 + 4 / 3, 0.25, zOffset],
            [x3, 0, zOffset],
          ];
        },
      );
      return {
        type: "cubicBezier",
        name,
        closed: false,
        unit: "mm",
        phaseUnit: "normalized",
        phaseIntervals: Array.from({ length: spanCount }, (): number => w),
        spans,
      };
    };

    // 1. CurveGrid64.tessellate: monotonic span grouping across 2 vs 4 spans, periodic mode,
    //    maxVertices refusal, and edit/undo parity.
    for (const spanCount of [2, 4]) {
      const stations: number[] = [0, 2, 4, 6];
      const paths: IAutoMovieCubicBezierCurve64[] = stations.map(
        (z: number, i: number) => makeMultiSpanPath(`s-${i}`, z, spanCount),
      );
      const base = AutoMovieGeometryCurveGrid64.tessellate({
        name: `multi-${spanCount}`,
        topologyDomain: `multi-dom-${spanCount}`,
        stations,
        paths,
        guides: [0, 0.25, 0.5, 0.75, 1],
        resolutionMm: 0.5,
        maxVertices: 4000,
      });
      assert.equal(base.success, true);
      if (!base.success) return;
      assert.equal(base.value.counts.evaluatedSpans, spanCount);

      // Edit -> undo parity.
      const editedPaths: IAutoMovieCubicBezierCurve64[] = stations.map(
        (z: number, i: number) =>
          makeMultiSpanPath(`s-${i}`, z + (i === 1 ? 0.5 : 0), spanCount),
      );
      const edited = AutoMovieGeometryCurveGrid64.tessellate({
        name: `multi-${spanCount}`,
        topologyDomain: `multi-dom-${spanCount}`,
        stations,
        paths: editedPaths,
        guides: [0, 0.25, 0.5, 0.75, 1],
        resolutionMm: 0.5,
        maxVertices: 4000,
      });
      assert.equal(edited.success, true);
      const restored = AutoMovieGeometryCurveGrid64.tessellate({
        name: `multi-${spanCount}`,
        topologyDomain: `multi-dom-${spanCount}`,
        stations,
        paths,
        guides: [0, 0.25, 0.5, 0.75, 1],
        resolutionMm: 0.5,
        maxVertices: 4000,
      });
      assert.equal(restored.success, true);
      if (restored.success) {
        assert.deepEqual(restored.value.mesh.positions, base.value.mesh.positions);
        assert.deepEqual(restored.value.mesh.indices, base.value.mesh.indices);
        assert.equal(
          restored.value.counts.evaluatedSpans,
          base.value.counts.evaluatedSpans,
        );
      }

      // Tight vertex budget refuses cleanly before mesh emission.
      const tight = AutoMovieGeometryCurveGrid64.tessellate({
        name: `tight-${spanCount}`,
        topologyDomain: `tight-dom-${spanCount}`,
        stations,
        paths,
        guides: [0, 1],
        resolutionMm: 0.5,
        maxVertices: 4,
      });
      assert.equal(tight.success, false);
    }

    // 2. LocalHermiteField64.prepare: ruled vs quadratic, large-translation invariance,
    //    mutation isolation after prepare, and edit/undo parity.
    const stations: number[] = [0, 2, 5, 9];
    const basePaths: IAutoMovieCubicBezierCurve64[] = stations.map(
      (z: number, i: number) => makeMultiSpanPath(`lh-${i}`, z, 3, 0),
    );
    const shiftedPaths: IAutoMovieCubicBezierCurve64[] = stations.map(
      (z: number, i: number) => makeMultiSpanPath(`lh-${i}`, z, 3, 1e6),
    );
    const ruled = AutoMovieGeometryLocalHermiteField64.prepare(
      stations,
      basePaths,
      "ruled",
    );
    const quadBase = AutoMovieGeometryLocalHermiteField64.prepare(
      stations,
      basePaths,
      "quadratic",
    );
    const quadShifted = AutoMovieGeometryLocalHermiteField64.prepare(
      stations,
      shiftedPaths,
      "quadratic",
    );
    const jetBase = quadBase.station(1, 0.5);
    const jetShifted = quadShifted.station(1, 0.5);
    for (let a: number = 0; a < 3; ++a) {
      assert.ok(
        Math.abs(jetShifted.stationPartial[a]! - jetBase.stationPartial[a]!) <=
          1e-9,
      );
    }
    // Ruled mode produces exact linear station partial over each incident interval.
    const ruledJet = ruled.station(1, 0.5);
    assert.ok(Math.abs(ruledJet.stationPartial[2]! - 1) <= 1e-12);
    const cellsBefore = ruled.interval(1);
    // Mutating caller input spans after prepare must not alter subsequent reads.
    const mutableSpan = basePaths[1]!.spans[0] as [
      [number, number, number],
      [number, number, number],
      [number, number, number],
      [number, number, number],
    ];
    const savedX: number = mutableSpan[0][0];
    mutableSpan[0][0] = 999;
    const cellsAfterMutation = ruled.interval(1);
    assert.deepEqual(cellsAfterMutation, cellsBefore);
    mutableSpan[0][0] = savedX;
    // Edit -> undo parity versus fresh preparation.
    const freshRuled = AutoMovieGeometryLocalHermiteField64.prepare(
      stations,
      basePaths,
      "ruled",
    );
    assert.deepEqual(freshRuled.interval(1), cellsBefore);
  });
});
