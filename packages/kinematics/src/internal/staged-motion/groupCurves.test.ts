import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { evaluateGroups } from "./evaluateGroups";
import { groupCurves } from "./groupCurves";

describe("Bucketed and finger-cached staged curve groups", (): void => {
  test("unequal interior knots need no pairwise search, equal ones occupy one group", () => {
    for (const count of [32, 64]) {
      let reads = 0;
      const curves = Array.from({ length: count }, (_, i): IAutoMovieStagedCurve => {
        const times = Float64Array.of(0, (i + 1) / (count + 1), 1, 2, 3);
        const coefficients = new Float64Array(16);
        coefficients[1] = 1;
        return { kind: "scalar", width: 1, get times() { ++reads; return times; }, coefficients };
      });
      const places = Int32Array.from(curves, (_, i) => i);
      const distinct = groupCurves(curves, places, new Float64Array(count));
      assert.equal(distinct.length, count);
      assert.deepEqual(distinct.map(({ slots }) => slots[0]), [...places]);
      assert.ok(reads <= 3 * count);
      reads = 0;
      const uniform = groupCurves(curves.map(() => curves[0]!), places, new Float64Array(count));
      assert.equal(uniform.length, 1);
      assert.deepEqual(uniform[0]!.slots, places);
      assert.ok(reads <= 3 * count);
      reads = 0;
      groupCurves(curves, new Int32Array(count).fill(-1), new Float64Array(count));
      assert.equal(reads, 0);
    }
  });

  test("collapses multi-knot constant curves into still and matches locateCurvePiece on uneven knots and repeats", (): void => {
    const constantMulti: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 0.2, 0.7, 2),
      coefficients: Float64Array.of(3.5, 0, 0, 0, 3.5, 0, 0, 0, 3.5, 0, 0, 0),
    };
    const unevenTimes: Float64Array = Float64Array.of(0, 0.05, 0.1, 0.9, 1.0, 1.02, 2.0, 3.0);
    const coeffs: Float64Array = new Float64Array(4 * (unevenTimes.length - 1));
    for (let i: number = 0; i < unevenTimes.length - 1; ++i) {
      coeffs[4 * i] = i + 1;
      coeffs[4 * i + 1] = 0.5;
      coeffs[4 * i + 2] = -0.1;
      coeffs[4 * i + 3] = 0.02;
    }
    const repeated: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: unevenTimes,
      coefficients: coeffs,
      repeats: { count: 3, rise: Float64Array.of(2) },
    };

    const places: Int32Array = Int32Array.of(0, 1);
    const still: Float64Array = new Float64Array(2);
    const groups = groupCurves([constantMulti, repeated], places, still);
    assert.equal(still[0], 3.5);
    assert.equal(groups.length, 1);
    assert.ok(groups[0]!.invBucketWidth > 0);

    const cursor: Int32Array = new Int32Array(groups.length);
    const refVal: Float64Array = new Float64Array(1);
    const refRate: Float64Array = new Float64Array(1);
    for (const side of ["right", "left"] as const) {
      for (const second of [-0.5, 0, 0.05, 0.075, 0.9, 1.0, 1.01, 2.5, 3.0, 3.05, 6.0, 8.99, 9.0, 10]) {
        const values: Float64Array = Float64Array.from(still);
        const rates: Float64Array = new Float64Array(2);
        evaluateGroups(groups, second, side, values, rates, cursor);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(repeated, second, side, refVal, refRate, 0);
        assert.equal(values[0], 3.5);
        assert.ok(Math.abs(values[1]! - refVal[0]!) <= 1e-12, `val mismatch at ${second} (${side})`);
        assert.ok(Math.abs(rates[1]! - refRate[0]!) <= 1e-12, `rate mismatch at ${second} (${side})`);
      }
    }
  });
});
