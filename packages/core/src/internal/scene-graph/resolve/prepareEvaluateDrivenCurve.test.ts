import { AutoMovieGeometrySceneGraphOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieDrivenCurve, IAutoMovieDrivenCurvePoint } from "@automovie/interface";

import { evaluateDrivenCurve } from "./evaluateDrivenCurve";

const prepareEvaluateDrivenCurve = AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve;

const CURVE: IAutoMovieDrivenCurve = {
  points: [
    { source: 0, output: 0 },
    { source: 1, output: 10 },
    { source: 3, output: 4 },
  ],
};

describe("prepareEvaluateDrivenCurve", () => {
  test("interpolates between keys, reads keys exactly and holds both ends", () => {
    const evaluate = prepareEvaluateDrivenCurve(CURVE);
    // 10 + (4 - 10) * (2 - 1) / (3 - 1) = 7.
    for (const [source, output] of [
      [2, 7], [0.5, 5], [1, 10], [3, 4], [0, 0], [9, 4], [-5, 0], [undefined, 0], [2, 7],
    ] as const)
      assert.equal(evaluate(source), output);
    const single = prepareEvaluateDrivenCurve({ points: [{ source: 2, output: 6 }] });
    assert.deepEqual([-1, 2, 5, undefined].map(single), [6, 6, 6, 6]);
  });

  test("reads the curve once, before any evaluation", () => {
    let reads = 0;
    const points: IAutoMovieDrivenCurvePoint[] = CURVE.points;
    const curve = {
      get points() {
        ++reads;
        return points;
      },
    };
    const evaluate = prepareEvaluateDrivenCurve(curve);
    const prepared = reads;
    for (const source of [2.5, 0.25, 3, -1, 1.5, undefined]) evaluate(source);
    assert.equal(reads, prepared);
    assert.equal(evaluateDrivenCurve(1.5, curve), evaluate(1.5));
  });

  test("defers an invalid curve's refusal to each evaluation", () => {
    for (const [points, message] of [
      [[], /curve\.points must contain at least one point/],
      [[{ source: 1, output: 0 }, { source: 1, output: 2 }], /strictly increasing, but point 1 was 1 after 1/],
      [[{ source: 1, output: 0 }, { source: 0, output: 2 }], /strictly increasing, but point 1 was 0 after 1/],
    ] as [IAutoMovieDrivenCurvePoint[], RegExp][]) {
      const evaluate = prepareEvaluateDrivenCurve({ points });
      assert.throws(() => evaluate(0), message);
      assert.throws(() => evaluate(0), message);
    }
  });
});
