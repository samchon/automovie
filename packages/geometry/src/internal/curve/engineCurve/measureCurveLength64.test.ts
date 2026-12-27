import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, ulps } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieGeometryError, IAutoMovieMeasureCurveLength64 } from "@automovie/interface";

import { AutoMovieGeometryCurve } from "../../../geometry/curve/AutoMovieGeometryCurve";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { readGeometryRefusal } from "../../test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
import { measureCurveLength64 } from "./measureCurveLength64";

function constant(start: number, end: number, speed: AutoMovieVector3Tuple): IAutoMovieMeasureCurveLength64.IPieces[number] {
  return { domain: { start, end }, derivative: () => speed };
}

describe("measureCurveLength64", () => {
  test("integrates a constant speed over its domain", () => {
    // |(3, 4, 0)| = 5 over a width of 2, plus |(0, 0, 1)| over 3.
    const measured = requireGeometryValue(measureCurveLength64([
      constant(0, 2, [3, 4, 0]),
      constant(-1, 2, [0, 0, 1]),
    ], 1e-9));
    assert.ok(nclose(measured.lengthMm, 13, ulps(13, 64)), `${measured.lengthMm}`);
    assert.ok(measured.differenceMm <= ulps(13, 64), `${measured.differenceMm}`);
  });

  test("meets the closed length of a line and a parabola within the deviation asked for, in any direction and size", () => {
    // The line t^3 is run through at an uneven speed. (t, t^2) has the speed sqrt(1 + 4 t^2),
    // whose integral over [0, 1] is sqrt(5) / 2 + asinh(2) / 4. The sizes are 1 mm and 1 km.
    const curves: readonly { exact: number; at: (t: number) => AutoMovieVector3Tuple }[] = [
      { exact: 1, at: (t) => [3 * t * t, 0, 0] },
      { exact: Math.sqrt(5) / 2 + Math.asinh(2) / 4, at: (t) => [1, 2 * t, 0] },
    ];
    for (const { exact, at } of curves)
      for (const size of [1, 1e6])
        for (const { turn } of TURNED_FRAMES)
          for (const share of [1e-3, 1e-6, 1e-9]) {
            const piece: IAutoMovieMeasureCurveLength64.IPieces[number] = {
              domain: { start: 0, end: 1 },
              derivative: (t: number): AutoMovieVector3Tuple => {
                const [x, y, z] = at(t);
                return turn([size * x, size * y, size * z]);
              },
            };
            const { lengthMm, differenceMm } = requireGeometryValue(measureCurveLength64([piece], share * size));
            assert.ok(nclose(lengthMm, size * exact, share * size), `${lengthMm} of ${size * exact}`);
            assert.ok(differenceMm <= share * size, `${differenceMm} of ${share * size}`);
          }
  });

  test("ends at the rounding of its sum where that does not allow the deviation, and tells the difference reached", () => {
    const exact: number = Math.sqrt(5) / 2 + Math.asinh(2) / 4;
    const parabola: IAutoMovieMeasureCurveLength64.IPieces[number] = {
      domain: { start: 0, end: 1 },
      derivative: (t: number): AutoMovieVector3Tuple => [1, 2 * t, 0],
    };
    const { lengthMm, differenceMm } = requireGeometryValue(measureCurveLength64([parabola], Number.MIN_VALUE));
    // Both sums of a part take 32 roundings, and the parts add up to the whole.
    assert.ok(differenceMm <= ulps(exact, 64), `${differenceMm}`);
    assert.ok(nclose(lengthMm, exact, ulps(exact, 64)), `${lengthMm}`);
  });

  test("halves only where the speed bends, however often that takes", () => {
    // The speed |t - 1/3| has a corner, and its integral over [0, 1] is (1/9 + 4/9) / 2.
    let read: number = 0;
    const corner: IAutoMovieMeasureCurveLength64.IPieces[number] = {
      domain: { start: 0, end: 1 },
      derivative: (t: number): AutoMovieVector3Tuple => {
        ++read;
        return [t - 1 / 3, 0, 0];
      },
    };
    const measured = requireGeometryValue(measureCurveLength64([corner], 1e-9));
    assert.ok(Math.abs(measured.lengthMm - 5 / 18) <= 1e-9, `${measured.lengthMm}`);
    // One part in each level holds the corner, so sixteen readings a level and far fewer than thirty levels.
    assert.ok(read <= 30 * 16, `${read}`);
  });

  test("integrates a degree-fifteen speed exactly and a zero speed as zero", () => {
    const fifteen = requireGeometryValue(measureCurveLength64([{ domain: { start: 0, end: 1 }, derivative: (t: number): AutoMovieVector3Tuple => [t ** 15, 0, 0] }], 1e-9));
    assert.ok(nclose(fifteen.lengthMm, 1 / 16, ulps(1 / 16, 64)), `${fifteen.lengthMm}`);
    assert.ok(fifteen.differenceMm <= ulps(1 / 16, 64), `${fifteen.differenceMm}`);
    assert.deepEqual(requireGeometryValue(measureCurveLength64([constant(0, 1, [0, 0, 0])], 1e-9)), { lengthMm: 0, differenceMm: 0 });
  });

  test("refuses a chart too narrow for its quadrature nodes and rethrows the derivative's own exception", () => {
    assert.match(readGeometryRefusal(measureCurveLength64([constant(1, 1 + Number.EPSILON, [1, 0, 0])], 1e-9)), /nodes are not representable/);
    const original: Error = new Error("source stopped");
    assert.throws(
      () => measureCurveLength64([{ domain: { start: 0, end: 1 }, derivative: (): never => { throw original; } }], 1e-9),
      (error: unknown): boolean => error === original,
    );
  });

  test("refuses no pieces, a nonincreasing or overflowing domain and no permitted deviation", () => {
    assert.match(readGeometryRefusal(measureCurveLength64([], 1e-9)), /original piece/);
    assert.match(
      readGeometryRefusal(measureCurveLength64([constant(1, 1, [1, 0, 0])], 1e-9)),
      /increasing representable domains/,
    );
    assert.match(
      readGeometryRefusal(measureCurveLength64([constant(-Number.MAX_VALUE, Number.MAX_VALUE, [1, 0, 0])], 1e-9)),
      /increasing representable domains/,
    );
    for (const deviation of [0, -1, -Number.MIN_VALUE])
      assert.match(
        readGeometryRefusal(measureCurveLength64([constant(0, 1, [1, 0, 0])], deviation)),
        /positive permitted deviation/,
      );
  });

  test("refuses an overflowing derivative", () => {
    assert.match(
      readGeometryRefusal(measureCurveLength64([constant(0, 1, [Number.MAX_VALUE, Number.MAX_VALUE, 0])], 1e-9)),
      /overflow|not representable/,
    );
  });

  test("keeps a refused derivative and stops before later quadrature nodes", () => {
    const refusal = refuseGeometry(
      "measurement",
      "The original derivative is unavailable at this interior station.",
      { path: "neck.derivative" },
    );
    const sampled: number[] = [];
    const piece: IAutoMovieMeasureCurveLength64.ICheckedPiece<IAutoMovieGeometryError> = {
      domain: { start: 0, end: 1 },
      derivative(parameter) {
        sampled.push(parameter);
        return parameter > 0 && parameter < 1
          ? refusal
          : { success: true, value: [3, 4, 0] };
      },
    };
    const result = AutoMovieGeometryCurve.measureCurveLength64([piece], 1e-9, true);
    assert.strictEqual(result, refusal);
    assert.deepEqual(sampled.slice(0, 2), [0, 1]);
    assert.equal(sampled.length, 3);
  });

  test("keeps the ordinary quadrature values for admitted original derivatives", () => {
    const piece = constant(0, 2, [3, 4, 0]);
    const expected = AutoMovieGeometryCurve.measureCurveLength64([piece], 1e-9);
    const actual = AutoMovieGeometryCurve.measureCurveLength64([
      {
        domain: piece.domain,
        derivative: (parameter) => ({ success: true, value: piece.derivative(parameter) }),
      },
    ], 1e-9, true);
    assert.deepEqual(actual, { success: true, value: expected });
  });

  test("retains a derivative warning with a successful measurement", () => {
    const [finding] = refuseGeometry("measurement", "The source reported a warning.", {
      path: "neck.derivative",
    }).errors;
    const warning: IAutoMovieGeometryError = { ...finding!, severity: "warning" };
    const piece: IAutoMovieMeasureCurveLength64.ICheckedPiece<IAutoMovieGeometryError> = {
      domain: { start: 0, end: 2 },
      derivative: (parameter) => parameter === 0
        ? { success: true, value: [3, 4, 0], warnings: [warning] }
        : { success: true, value: [3, 4, 0] },
    };
    const result = measureCurveLength64([piece], 1e-9);
    const measured = requireGeometryValue(result);
    assert.ok(nclose(measured.lengthMm, 10, ulps(10, 64)), `${measured.lengthMm}`);
    assert.deepEqual(result.warnings, [warning]);
  });
});
