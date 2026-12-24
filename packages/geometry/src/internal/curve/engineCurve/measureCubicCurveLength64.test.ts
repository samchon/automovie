import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, ulps } from "@automovie/config";
import type { IAutoMovieCubicBezierCurve64 } from "@automovie/interface";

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
      1e-9,
    );
    assert.ok(nclose(measured.lengthMm, 7, ulps(7, 64)), `${measured.lengthMm}`);
    assert.ok(measured.differenceMm <= ulps(7, 64), `${measured.differenceMm}`);
  });

  test("meets the closed length of a parabola of a millimetre and of a kilometre in proportion", () => {
    // (t, t^2) raised to a cubic, of length sqrt(5) / 2 + asinh(2) / 4.
    const exact: number = Math.sqrt(5) / 2 + Math.asinh(2) / 4;
    for (const size of [1, 1e6])
      for (const share of [1e-3, 1e-6, 1e-9]) {
        const parabola = curve([[[0, 0, 0], [size / 3, 0, 0], [(2 * size) / 3, size / 3, 0], [size, size, 0]]]);
        const { lengthMm, differenceMm } = measureCubicCurveLength64(parabola, share * size);
        assert.ok(nclose(lengthMm, size * exact, share * size), `${lengthMm} of ${size * exact}`);
        assert.ok(differenceMm <= share * size, `${differenceMm}`);
      }
  });

  test("measures a quarter circle's cubic within the deviation it is asked for", () => {
    // The cubic with the usual handle k = 4 (sqrt 2 - 1) / 3 keeps to the unit circle within 2.8e-4.
    const k: number = (4 * (Math.SQRT2 - 1)) / 3;
    const quarter = curve([[[1, 0, 0], [1, k, 0], [k, 1, 0], [0, 1, 0]]]);
    const fine: number = measureCubicCurveLength64(quarter, 1e-12).lengthMm;
    assert.ok(Math.abs(fine - Math.PI / 2) <= 2.8e-4 * Math.PI, `${fine}`);
    for (const deviation of [1e-3, 1e-6, 1e-9])
      assert.ok(Math.abs(measureCubicCurveLength64(quarter, deviation).lengthMm - fine) <= deviation);
  });

  test("refuses a speed integral that overflows from finite controls", () => {
    const M: number = Number.MAX_VALUE;
    assert.throws(() => measureCubicCurveLength64(curve([[[-M, 0, 0], [M, 0, 0], [-M, 0, 0], [M, 0, 0]]]), 1e-9), /Cubic speed integration overflow/);
  });

  test("refuses a deviation that is not positive", () => {
    const line = curve([
      [
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
        [3, 0, 0],
      ],
    ]);
    for (const deviation of [0, NaN])
      assert.throws(() => measureCubicCurveLength64(line, deviation), /positive permitted deviation/);
  });
});
