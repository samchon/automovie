import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, observeWork, ulps } from "@automovie/config";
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

  test("bounds its error on a cusp, on near cusps and on an inner loop", () => {
    // 96 (s^2, s^3) for s from -1/2 to 1/2 turns back at a cusp. Its length is 2 ((25 / 4)^(3 / 2) - 8) 96 / 27.
    const cusp = curve([[[24, -12, 0], [-8, 12, 0], [-8, -12, 0], [24, 12, 0]]]);
    // 24 (s^3 / 3 - e^2 s, e s^2) has the speed 24 (s^2 + e^2), so its length is 2 + 24 e^2.
    // It crosses itself at s^2 = 3 e^2, which leaves a loop of any size.
    const bend = (e: number): IAutoMovieCubicBezierCurve64 => curve([[
      [12 * e * e - 1, 6 * e, 0], [1 + 4 * e * e, -2 * e, 0], [-1 - 4 * e * e, -2 * e, 0], [1 - 12 * e * e, 6 * e, 0],
    ]]);
    const cases: [IAutoMovieCubicBezierCurve64, number][] = [
      [cusp, 488 / 9],
      ...[0, 2 ** -20, 2 ** -10, 2 ** -2].map((e): [IAutoMovieCubicBezierCurve64, number] => [bend(e), 2 + 24 * e * e]),
    ];
    for (const [index, [shape, exact]] of cases.entries())
      for (const deviation of [1e-3, 1e-9]) {
        const { lengthMm, differenceMm } = measureCubicCurveLength64(shape, deviation);
        assert.ok(differenceMm <= deviation, `case ${index}: ${differenceMm}`);
        assert.ok(Math.abs(lengthMm - exact) <= differenceMm, `case ${index}: ${lengthMm} of ${exact}, stated ${differenceMm}`);
      }
  });

  test("bounds its error on a straight span that turns back once or twice, inside and at an end", () => {
    // Each row gives the controls of x(t) and the sum of its ways between the turns, all exact.
    const rows: [string, [number, number, number, number], number][] = [
      ["3 (4 t - 1)^2, one turn at 1/4", [3, -5, 3, 27], 30],
      ["(3 t - 1)^2, one turn at 1/3", [1, -1, 0, 4], 5],
      ["3 t^2, one turn at the start", [0, 0, 1, 3], 3],
      ["3 (1 - t)^2, one turn at the end", [3, 1, 0, 0], 3],
      ["16 t^3 - 24 t^2 + 9 t, turns at 1/4 and 3/4", [0, 3, -2, 1], 3],
      ["54 t^3 - 81 t^2 + 36 t, turns at 1/3 and 2/3", [0, 12, -3, 9], 11],
      ["8 t^3 - 6 t^2, turns at the start and at 1/2", [0, 0, -2, 2], 3],
      ["3 t^2 - 2 t^3, turns at both ends", [0, 0, 1, 1], 1],
    ];
    for (const [label, [a, b, c, d], way] of rows)
      for (const deviation of [1e-3, 1e-9]) {
        // The direction (2, 3, 6) has the exact length 7.
        const along = (x: number): [number, number, number] => [2 * x, 3 * x, 6 * x];
        const { lengthMm, differenceMm } = measureCubicCurveLength64(curve([[along(a), along(b), along(c), along(d)]]), deviation);
        assert.ok(differenceMm <= deviation, `${label}: ${differenceMm}`);
        assert.ok(Math.abs(lengthMm - 7 * way) <= differenceMm, `${label}: ${lengthMm} of ${7 * way}, stated ${differenceMm}`);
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

  test("charges the nodes of every part that it halves and changes no length for an observer", () => {
    const parabola: IAutoMovieCubicBezierCurve64["spans"][number] = [[0, 0, 0], [1 / 3, 0, 0], [2 / 3, 1 / 3, 0], [1, 1, 0]];
    const line: IAutoMovieCubicBezierCurve64["spans"][number] = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]];
    const observe = (spans: IAutoMovieCubicBezierCurve64["spans"], deviation: number): number => {
      const { plain, observed, after, charged, live, stops } = observeWork((work) =>
        measureCubicCurveLength64(curve(spans), deviation, work));
      assert.deepEqual(observed, plain);
      assert.deepEqual(after, plain);
      assert.equal(live, 0);
      assert.ok(stops.every(([stopped, held]) => stopped && held === 0));
      assert.deepEqual(Object.keys(charged), ["operations"]);
      return charged["operations"]!;
    };
    // An even speed needs no halving, so each span costs the eight nodes of one part.
    assert.equal(observe([line], 1e-9), 8);
    assert.equal(observe([line, line, line], 1e-9), 24);
    const [coarse, fine] = [observe([parabola], 1e-1), observe([parabola], 1e-12)];
    assert.ok(fine! > coarse! && fine! % 8 === 0, `${coarse} and ${fine}`);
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
    for (const deviation of [0, -1])
      assert.throws(() => measureCubicCurveLength64(line, deviation), /positive permitted deviation/);
  });
});
