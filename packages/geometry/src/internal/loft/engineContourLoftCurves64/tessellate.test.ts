import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieCubicBezierControls3, IAutoMovieCubicBezierCurve64 } from "@automovie/interface";

import { tessellate } from "./tessellate";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";

/** A closed cubic contour with one span per phase interval. */
function contour(spans: AutoMovieCubicBezierControls3[], closed: boolean = true): IAutoMovieCubicBezierCurve64 {
  return {
    type: "cubicBezier",
    name: "contour",
    closed,
    unit: "mm",
    phaseUnit: "turn",
    phaseIntervals: spans.map((): number => 1 / spans.length),
    spans,
  };
}

/** A 3 mm square of straight spans with controls at thirds. */
const square: AutoMovieCubicBezierControls3[] = [
  [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [3, 0, 0],
  ],
  [
    [3, 0, 0],
    [3, 1, 0],
    [3, 2, 0],
    [3, 3, 0],
  ],
  [
    [3, 3, 0],
    [2, 3, 0],
    [1, 3, 0],
    [0, 3, 0],
  ],
  [
    [0, 3, 0],
    [0, 2, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
];

describe("tessellate", () => {
  test("tags each flat span's start with its phase, restriction and net", () => {
    const knots: IAutoMovieContourLoftCurves64.IKnot[] = tessellate(contour(square), 0.1);
    assert.deepEqual(
      knots.map((knot) => [knot.p, knot.phase]),
      [
        [[0, 0, 0], 0],
        [[3, 0, 0], 0.25],
        [[3, 3, 0], 0.5],
        [[0, 3, 0], 0.75],
      ],
    );
    // The knot keeps the net of its refinement, so a consumer does not rebuild it.
    assert.deepEqual(knots[1]!.leaf, {
      net: square[1],
      original: square[1],
      path: 0,
      start: 0.25,
      end: 0.5,
      depth: 0,
    });
    // A moved knot leaves the net alone.
    knots[1]!.p[0] = 7;
    assert.deepEqual(knots[1]!.leaf!.net![0], [3, 0, 0]);
  });

  test("splits a span off the knots' line until the knots span an area", () => {
    // Two flat-enough spans meet only on the X axis; the first span's
    // de Casteljau midpoint (1.5, 0.75) restores a transverse knot.
    const lens: AutoMovieCubicBezierControls3[] = [
      [
        [0, 0, 0],
        [1, 1, 0],
        [2, 1, 0],
        [3, 0, 0],
      ],
      [
        [3, 0, 0],
        [2, -1, 0],
        [1, -1, 0],
        [0, 0, 0],
      ],
    ];
    const knots: IAutoMovieContourLoftCurves64.IKnot[] = tessellate(contour(lens), 10);
    assert.deepEqual(
      knots.map((knot) => [knot.p, knot.phase, knot.leaf!.depth, knot.leaf!.path]),
      [
        [[0, 0, 0], 0, 1, 0],
        [[1.5, 0.75, 0], 0.25, 1, 1],
        [[3, 0, 0], 0.5, 0, 0],
      ],
    );
  });

  test("refuses an open contour, a nonpositive tolerance and a span gap", () => {
    assert.throws(() => tessellate(contour(square, false), 0.1), /Closed cubic/);
    assert.throws(() => tessellate(contour(square), 0), /positive physical chord tolerance/);
    const gap: AutoMovieCubicBezierControls3[] = square.map(
      (span, k): AutoMovieCubicBezierControls3 => (k === 2 ? [[3, 3.5, 0], span[1], span[2], span[3]] : span),
    );
    assert.throws(() => tessellate(contour(gap), 0.1), /exact C0-connected source spans/);
  });

  test("enforces the shared leaf subdivision budget across a closed contour", () => {
    const lens: AutoMovieCubicBezierControls3[] = [
      [[0, 0, 0], [1, 1, 0], [2, 1, 0], [3, 0, 0]],
      [[3, 0, 0], [2, -1, 0], [1, -1, 0], [0, 0, 0]],
    ];
    assert.throws(() => tessellate(contour(lens), 1e-12), /leaf subdivision budget/);
    assert.throws(() => tessellate(contour(lens), 1e-3, 8), /leaf subdivision budget/);
  });

  test("distinguishes exact contour budget L vs L-1 on reversing rims from true zero-area hull and phase/depth limits (#8181)", () => {
    // 1. Reversing rim with nonzero transverse bow: initial flat partition yields collinear
    // endpoints, so the area-restoration loop splits once to reach L = 3 leaves.
    const bowedReversing: AutoMovieCubicBezierControls3[] = [
      [[0, 0, 0], [1, 1, 0], [2, 1, 0], [3, 0, 0]],
      [[3, 0, 0], [2, 1, 0], [1, 1, 0], [0, 0, 0]],
    ];
    const bowedKnots: IAutoMovieContourLoftCurves64.IKnot[] = tessellate(contour(bowedReversing), 10);
    const exactBowed: number = bowedKnots.length;
    assert.equal(exactBowed, 3);
    assert.equal(tessellate(contour(bowedReversing), 10, exactBowed).length, exactBowed);
    assert.throws(() => tessellate(contour(bowedReversing), 10, exactBowed - 1), /leaf subdivision budget/);

    // 2. Pure 1D reversing rim with zero transverse extent: chord partition splits to L leaves,
    // and the area-restoration check terminates cleanly on geometric zero-area hull (never throws).
    const flatReversing: AutoMovieCubicBezierControls3[] = [
      [[0, 0, 0], [5, 0, 0], [-2, 0, 0], [3, 0, 0]],
      [[3, 0, 0], [-2, 0, 0], [5, 0, 0], [0, 0, 0]],
    ];
    const flatKnots: IAutoMovieContourLoftCurves64.IKnot[] = tessellate(contour(flatReversing), 0.25);
    const exactFlat: number = flatKnots.length;
    assert.ok(exactFlat >= 8);
    assert.equal(tessellate(contour(flatReversing), 0.25, exactFlat).length, exactFlat);
    assert.throws(() => tessellate(contour(flatReversing), 0.25, exactFlat - 1), /leaf subdivision budget/);

    // 3. Unrepresentable phase midpoint in area-restoration loop reports phase unresolved, not budget.
    const tinyPhase: IAutoMovieCubicBezierCurve64 = {
      type: "cubicBezier",
      name: "tiny-phase-lens",
      closed: true,
      unit: "mm",
      phaseUnit: "turn",
      phaseIntervals: [1, Number.EPSILON],
      spans: [
        [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]],
        [[3, 0, 0], [2, 1, 0], [1, 1, 0], [0, 0, 0]],
      ],
    };
    assert.throws(() => tessellate(tinyPhase, 10, 64), /phase is unresolved/);
  });
});
