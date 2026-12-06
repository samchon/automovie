import type { IAutoMovieCurvePrimitive64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { evaluateCurve64 } from "./evaluateCurve64";

const polyline: IAutoMovieCurvePrimitive64 = {
  type: "cubicBezier",
  name: "edge",
  closed: false,
  unit: "mm",
  phaseUnit: "mm",
  phaseIntervals: [2, 1],
  spans: [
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
  ],
};

describe("evaluateCurve64", () => {
  test("scales the span derivative by its phase width", () => {
    assert.deepEqual(evaluateCurve64(polyline, 1), {
      point: [1.5, 0, 0],
      tangentPerParameter: [1.5, 0, 0],
    });
  });

  test("selects the following piece at a seam and the last at the end", () => {
    assert.deepEqual(evaluateCurve64(polyline, 2), {
      point: [3, 0, 0],
      tangentPerParameter: [0, 3, 0],
    });
    assert.deepEqual(evaluateCurve64(polyline, 3), {
      point: [3, 3, 0],
      tangentPerParameter: [0, 3, 0],
    });
  });

  test("evaluates an analytic oval and its turn derivative", () => {
    const oval: IAutoMovieCurvePrimitive64 = {
      type: "analyticOval",
      name: "oval",
      closed: true,
      unit: "mm",
      phaseUnit: "turn",
      center: [1, 1, 0],
      u: [1, 0, 0],
      v: [0, 1, 0],
      radiusU: 2,
      radiusV: 1,
    };
    const start = evaluateCurve64(oval, 0);
    assert.deepEqual(start.point, [3, 1, 0]);
    assert.ok(Math.abs(start.tangentPerParameter[0]) <= 1e-15);
    assert.ok(Math.abs(start.tangentPerParameter[1] - 2 * Math.PI) <= 1e-15);
    assert.ok(Math.abs(start.tangentPerParameter[2]) <= 1e-15);
    assert.throws(() => evaluateCurve64(oval, 1.5), /one turn/);
  });

  test("refuses a negative or out-of-chart parameter", () => {
    assert.throws(() => evaluateCurve64(polyline, -1), /nonnegative curve parameter/);
    assert.throws(() => evaluateCurve64(polyline, 4), /Unresolved parameter partition/);
  });
});
