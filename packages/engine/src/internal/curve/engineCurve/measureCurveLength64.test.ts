import type { IAutoMovieMeasureCurveLength64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { measureCurveLength64 } from "./measureCurveLength64";

function constant(start: number, end: number, speed: [number, number, number]): IAutoMovieMeasureCurveLength64.IPieces[number] {
  return { domain: { start, end }, derivative: () => speed };
}

describe("measureCurveLength64", () => {
  test("integrates a constant speed over its domain", () => {
    // |(3, 4, 0)| = 5 over a width of 2, plus |(0, 0, 1)| over 3.
    const measured = measureCurveLength64([constant(0, 2, [3, 4, 0]), constant(-1, 2, [0, 0, 1])], 4);
    assert.ok(Math.abs(measured.lengthMm - 13) < 1e-12);
    assert.ok(measured.differenceMm < 1e-12);
  });

  test("refuses no pieces, a nonincreasing or overflowing domain and bad subdivisions", () => {
    assert.throws(() => measureCurveLength64([]), /original piece/);
    assert.throws(() => measureCurveLength64([constant(1, 1, [1, 0, 0])]), /increasing representable domains/);
    assert.throws(
      () => measureCurveLength64([constant(-Number.MAX_VALUE, Number.MAX_VALUE, [1, 0, 0])]),
      /increasing representable domains/,
    );
    assert.throws(() => measureCurveLength64([constant(0, 1, [1, 0, 0])], 0), /\[1,1024\]/);
  });

  test("refuses an overflowing derivative", () => {
    assert.throws(
      () => measureCurveLength64([constant(0, 1, [Number.MAX_VALUE, Number.MAX_VALUE, 0])]),
      /overflow|not representable/,
    );
  });
});
