import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryContourLoftCurves64 } from "./AutoMovieGeometryContourLoftCurves64";

function makeSquareContour(scale: number, closed: boolean = true): IAutoMovieCubicBezierCurve64 {
  const s: number = 3 * scale;
  const t1: number = scale;
  const t2: number = 2 * scale;
  const spans: AutoMovieCubicBezierControls3[] = [
    [[0, 0, 0], [t1, 0, 0], [t2, 0, 0], [s, 0, 0]],
    [[s, 0, 0], [s, t1, 0], [s, t2, 0], [s, s, 0]],
    [[s, s, 0], [t2, s, 0], [t1, s, 0], [0, s, 0]],
    [[0, s, 0], [0, t2, 0], [0, t1, 0], [0, 0, 0]],
  ];
  return {
    type: "cubicBezier",
    name: "square",
    closed,
    unit: "mm",
    phaseUnit: "turn",
    phaseIntervals: [0.25, 0.25, 0.25, 0.25],
    spans,
  };
}

describe("AutoMovieGeometryContourLoftCurves64", (): void => {
  test("indexes, samples, centres, partitions, tessellates and orients closed contours across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const squarePts: AutoMovieVector3Tuple[] = [
        [0, 0, 0],
        [scale, 0, 0],
        [scale, scale, 0],
        [0, scale, 0],
      ];
      const c = AutoMovieGeometryContourLoftCurves64.curve(squarePts);
      assert.ok(Math.abs(c.length - 4 * scale) <= 1e-11 * scale);

      // Periodic arc-length evaluation including wrapped negative and >1 phases
      const mid = AutoMovieGeometryContourLoftCurves64.at(c, 0.125);
      const wrapped = AutoMovieGeometryContourLoftCurves64.at(c, 1.125);
      assert.ok(Math.abs(mid[0] - 0.5 * scale) <= 1e-11 * scale && Math.abs(mid[1]) <= 1e-11 * scale);
      assert.deepEqual(mid, wrapped);

      // Uniform arc-length sampling & centroid
      const sampled = AutoMovieGeometryContourLoftCurves64.sample(c, 4, 0);
      assert.equal(sampled.length, 4);
      const center = AutoMovieGeometryContourLoftCurves64.centroid(sampled);
      assert.ok(Math.abs(center[0] - 0.5 * scale) <= 1e-11 * scale);
      assert.ok(Math.abs(center[1] - 0.5 * scale) <= 1e-11 * scale);

      // Area test: planar square has area; collinear/under-sized sets do not
      assert.equal(AutoMovieGeometryContourLoftCurves64.hasArea(squarePts), true);
      assert.equal(AutoMovieGeometryContourLoftCurves64.hasArea([[0, 0, 0], [scale, 0, 0], [2 * scale, 0, 0]]), false);
      assert.equal(AutoMovieGeometryContourLoftCurves64.hasArea([[0, 0, 0], [scale, 0, 0]]), false);

      // Exterior rotation starts at point farthest from the arc-length centroid
      const slitPts: AutoMovieVector3Tuple[] = [
        [0.1 * scale, 0, 0],
        [2 * scale, 0, 0],
        [0, scale, 0],
        [-scale, -scale, 0],
      ];
      const rotated = AutoMovieGeometryContourLoftCurves64.exterior(slitPts);
      assert.equal(rotated.length, slitPts.length);
      assert.deepEqual(rotated[0], [2 * scale, 0, 0]);

      // Tessellation, leaf controls materialization and chord partitioning
      const contour = makeSquareContour(scale);
      const knots = AutoMovieGeometryContourLoftCurves64.tessellate(contour, 0.1 * scale);
      assert.equal(knots.length, 4);
      const rebuilt = AutoMovieGeometryContourLoftCurves64.controls({
        original: contour.spans[0]!,
        path: 1,
        start: 0.125,
        end: 0.25,
        depth: 1,
      });
      assert.equal(rebuilt.length, 4);
      assert.ok(Math.abs(rebuilt[0]![0] - 1.5 * scale) <= 1e-11 * scale);
      assert.ok(Math.abs(rebuilt[3]![0] - 3 * scale) <= 1e-11 * scale);

      const curvedLeaf = {
        net: [[0, 0, 0], [scale, scale, 0], [2 * scale, scale, 0], [3 * scale, 0, 0]] as AutoMovieVector3Tuple[],
        start: 0,
        end: 1,
        depth: 0,
      };
      const parts = AutoMovieGeometryContourLoftCurves64.partition(curvedLeaf, 0.05 * scale);
      assert.ok(parts.length >= 2);
      assert.equal(parts[0]!.start, 0);
      assert.equal(parts.at(-1)!.end, 1);
    }

    // Refusals: missing restriction, no tolerance, open contour
    assert.throws(() =>
      AutoMovieGeometryContourLoftCurves64.controls({ start: 0, end: 1, depth: 0 }),
    );
    assert.throws(() =>
      AutoMovieGeometryContourLoftCurves64.partition(
        { net: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]], start: 0, end: 1, depth: 0 },
        0,
      ),
    );
    assert.throws(() =>
      AutoMovieGeometryContourLoftCurves64.tessellate(makeSquareContour(1, false), 0.1),
    );
    assert.throws(() =>
      AutoMovieGeometryContourLoftCurves64.tessellate(makeSquareContour(1, true), 0),
    );
  });

  test("forwards exact leaf subdivision budget L vs L-1 and separates geometric zero-area hull from budget exhaustion (#8181)", (): void => {
    const reversingRim: IAutoMovieCubicBezierCurve64 = {
      type: "cubicBezier",
      name: "reversing-rim",
      closed: true,
      unit: "mm",
      phaseUnit: "turn",
      phaseIntervals: [0.5, 0.5],
      spans: [
        [[0, 0, 0], [4, 1, 0], [-1, 1, 0], [3, 0, 0]],
        [[3, 0, 0], [-1, -1, 0], [4, -1, 0], [0, 0, 0]],
      ],
    };
    const exactKnots = AutoMovieGeometryContourLoftCurves64.tessellate(reversingRim, 0.25);
    const L: number = exactKnots.length;
    assert.ok(L >= 8);
    assert.equal(AutoMovieGeometryContourLoftCurves64.tessellate(reversingRim, 0.25, L).length, L);
    assert.throws(
      () => AutoMovieGeometryContourLoftCurves64.tessellate(reversingRim, 0.25, L - 1),
      /leaf subdivision budget/,
    );
    const span0Pieces = AutoMovieGeometryContourLoftCurves64.partition(
      { original: reversingRim.spans[0]!, path: 0, start: 0, end: 0.5, depth: 0 },
      0.25,
    );
    assert.equal(
      AutoMovieGeometryContourLoftCurves64.partition(
        { original: reversingRim.spans[0]!, path: 0, start: 0, end: 0.5, depth: 0 },
        0.25,
        span0Pieces.length,
      ).length,
      span0Pieces.length,
    );
    assert.throws(
      () =>
        AutoMovieGeometryContourLoftCurves64.partition(
          { original: reversingRim.spans[0]!, path: 0, start: 0, end: 0.5, depth: 0 },
          0.25,
          span0Pieces.length - 1,
        ),
      /leaf subdivision budget/,
    );
  });
});
