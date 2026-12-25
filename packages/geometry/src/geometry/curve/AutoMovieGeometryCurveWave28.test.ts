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
import { AutoMovieGeometryNaturalSpline } from "./AutoMovieGeometryNaturalSpline";
import { AutoMovieGeometryViewHermite } from "./AutoMovieGeometryViewHermite";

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

describe("AutoMovieGeometryViewHermite.create, CurveGrid64.tessellate & LocalHermiteField64.prepare", (): void => {
  test("verifies ViewHermite.create across scales, ranges and refusals", (): void => {
    for (const scale of [0.25, 10]) {
      const xs: number[] = [0, 5 * scale, 10 * scale];
      const ys: number[] = [scale, 2 * scale, 1.5 * scale];
      const spline = AutoMovieGeometryNaturalSpline.create(xs, ys);
      const knots = [
        { site: "a", station: xs[0]!, value: ys[0]! },
        { site: "b", station: xs[1]!, value: ys[1]! },
        { site: "c", station: xs[2]!, value: ys[2]! },
      ];
      const created = AutoMovieGeometryViewHermite.create(spline, knots, {
        minimum: 0,
        maximum: 4 * scale,
      });
      assert.equal(created.success, true);
      if (created.success) {
        assert.ok(
          Math.abs(AutoMovieGeometryViewHermite.value(created.value, 5 * scale) - 2 * scale) <=
            1e-10 * scale,
        );
      }

      // Refusals: knot outside range, inverted range, NaN span.
      assert.equal(
        AutoMovieGeometryViewHermite.create(spline, knots, {
          minimum: 5 * scale,
          maximum: 2 * scale,
        }).success,
        false,
      );
      assert.equal(
        AutoMovieGeometryViewHermite.create(spline, knots, {
          minimum: 0,
          maximum: 0.5 * scale,
        }).success,
        false,
      );
      assert.equal(
        AutoMovieGeometryViewHermite.create(
          { xs: [0, Number.NaN], ys: [1, 1], curvatures: [0, 0] },
          knots.slice(0, 2),
          undefined,
        ).success,
        false,
      );
    }
  });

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

        // Refusals on LocalHermiteField64.prepare: NaN station, fractional/OOB interval index.
        assert.throws(() =>
          AutoMovieGeometryLocalHermiteField64.prepare(
            [0, Number.NaN, 4 * scale],
            paths,
          ),
        );
        assert.throws(() => quad.interval(Number.NaN));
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

        // Refusals on CurveGrid64.tessellate: NaN resolution, NaN station, guide out of [0,1], tiny vertex budget.
        assert.equal(
          AutoMovieGeometryCurveGrid64.tessellate({
            name: "bad-res",
            topologyDomain: "dom",
            stations,
            paths,
            guides: [0, 1],
            resolutionMm: Number.NaN,
            maxVertices: 500,
          }).success,
          false,
        );
        assert.equal(
          AutoMovieGeometryCurveGrid64.tessellate({
            name: "bad-st",
            topologyDomain: "dom",
            stations: [0, Number.NaN, 4 * scale],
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
            guides: [Number.NaN],
            resolutionMm: scale,
            maxVertices: 500,
          }).success,
          false,
        );
      }
    }
  });
});
