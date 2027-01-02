import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readKnot } from "./readKnot";

function makeCurve(
  kind: IAutoMovieStagedCurve["kind"],
  width: 1 | 3 | 4,
  times: Float64Array,
  coefficients: Float64Array,
  extra?: Partial<Pick<IAutoMovieStagedCurve, "terminal" | "repeats">>,
): IAutoMovieStagedCurve {
  return { kind, width, times, coefficients, ...extra };
}

describe("readKnot", (): void => {
  test("matches readStagedCurve bit-for-bit across widths 1, 3, and 4 on playback and arbitrary seeks", (): void => {
    const curves: readonly IAutoMovieStagedCurve[] = [
      makeCurve(
        "scalar",
        1,
        Float64Array.of(0, 1, 2.5),
        Float64Array.of(1, 2, -0.5, 0.25, 2.75, -1, 0.75, -0.1),
        { terminal: Float64Array.of(9) },
      ),
      makeCurve(
        "place",
        3,
        Float64Array.of(0, 2),
        Float64Array.of(
          0.5, 1.0, -0.2, 0.05,
          -1.0, 0.25, 0.1, -0.02,
          2.0, -0.5, 0.0, 0.01,
        ),
        { repeats: { count: 3, rise: Float64Array.of(1, -0.5, 0.25) } },
      ),
      makeCurve(
        "attitude",
        4,
        Float64Array.of(0, 1),
        Float64Array.of(
          0, 0.1, 0, 0,
          0, 0.2, -0.05, 0,
          0, -0.1, 0, 0.02,
          1, -0.01, 0.005, 0,
        ),
      ),
    ];

    const querySeconds: readonly number[] = [-0.5, 0, 0.35, 1, 1.75, 2.5, 4.25, 7];
    const sides: readonly ("left" | "right")[] = ["left", "right"];
    for (const curve of curves) {
      const refVal = new Float64Array(curve.width);
      const refRate = new Float64Array(curve.width);
      const intoVal = new Float64Array(curve.width);
      const intoRate = new Float64Array(curve.width);
      for (const second of querySeconds) {
        for (const side of sides) {
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(
            curve,
            second,
            side,
            refVal,
            refRate,
          );
          const knot = readKnot(curve, second, side);
          assert.equal(knot.second, second);
          assert.equal(knot.value.length, curve.width);
          assert.equal(knot.rate.length, curve.width);
          for (let c: number = 0; c < curve.width; ++c) {
            assert.ok(Object.is(knot.value[c], refVal[c]));
            assert.ok(Object.is(knot.rate[c], refRate[c]));
          }
          readKnot.into(curve, second, side, intoVal, intoRate);
          for (let c: number = 0; c < curve.width; ++c) {
            assert.ok(Object.is(intoVal[c], refVal[c]));
            assert.ok(Object.is(intoRate[c], refRate[c]));
          }
          if (curve.width === 1) {
            assert.ok(Object.is(readKnot.scalarValue(curve, second, side), refVal[0]));
          }
        }
      }
    }
  });

  test("isolates reused scratch buffers across re-entrant calls and throwing curve getters", (): void => {
    const outerCurve = makeCurve(
      "place",
      3,
      Float64Array.of(0, 1),
      Float64Array.of(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12),
    );
    const innerCurve = makeCurve(
      "scalar",
      1,
      Float64Array.of(0, 1),
      Float64Array.of(42, -3, 0.5, 0),
    );
    const expectedOuter = readKnot(outerCurve, 0.5, "right");
    const expectedInner = readKnot(innerCurve, 0.25, "right");

    let nested: ReturnType<typeof readKnot> | undefined;
    let nestedScalar: number | undefined;
    const reentrant: IAutoMovieStagedCurve = {
      ...outerCurve,
      get coefficients(): Float64Array {
        nested = readKnot(innerCurve, 0.25, "right");
        nestedScalar = readKnot.scalarValue(innerCurve, 0.25, "right");
        return outerCurve.coefficients;
      },
    };
    assert.deepEqual(readKnot(reentrant, 0.5, "right"), expectedOuter);
    assert.deepEqual(nested, expectedInner);
    assert.equal(nestedScalar, expectedInner.value[0]);

    const broken: IAutoMovieStagedCurve = {
      ...innerCurve,
      get times(): Float64Array {
        throw new Error("curve-getter-fail");
      },
    };
    assert.throws(() => readKnot(broken, 0.5, "right"), /curve-getter-fail/u);
    assert.throws(() => readKnot.scalarValue(broken, 0.5, "right"), /curve-getter-fail/u);
    assert.deepEqual(readKnot(outerCurve, 0.5, "right"), expectedOuter);
    assert.equal(readKnot.scalarValue(innerCurve, 0.25, "right"), expectedInner.value[0]);
  });
});
