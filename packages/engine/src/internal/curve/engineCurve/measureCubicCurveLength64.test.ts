import type { IAutoMovieCubicBezierCurve64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { measureCubicCurveLength64 } from "./measureCubicCurveLength64";

function curve(spans: IAutoMovieCubicBezierCurve64["spans"]): IAutoMovieCubicBezierCurve64 {
  return {
    type: "cubicBezier",
    name: "edge",
    closed: false,
    unit: "mm",
    phaseUnit: "normalized",
    phaseIntervals: spans.map(() => 1 / spans.length),
    spans,
  };
}

describe("measureCubicCurveLength64", () => {
  test("integrates a straight polyline exactly", () => {
    // Two uniform segments of lengths 3 and 4 (a 3-4-5 run along y).
    const measured = measureCubicCurveLength64(
      curve([
        [
          [0, 0, 0],
          [1, 0, 0],
          [2, 0, 0],
          [3, 0, 0],
        ],
        [
          [3, 0, 0],
          [3, 4 / 3, 0],
          [3, 8 / 3, 0],
          [3, 4, 0],
        ],
      ]),
    );
    assert.ok(Math.abs(measured.lengthMm - 7) < 1e-12);
    assert.ok(measured.differenceMm < 1e-12);
  });

  test("refuses subdivisions outside [1, 1024]", () => {
    const line = curve([
      [
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
        [3, 0, 0],
      ],
    ]);
    assert.throws(() => measureCubicCurveLength64(line, 0), /\[1,1024\]/);
    assert.throws(() => measureCubicCurveLength64(line, 1025), /\[1,1024\]/);
  });
});
