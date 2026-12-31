import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCurvePrimitive64 } from "@automovie/interface";

import { assertCurve64 } from "./assertCurve64";

const line = [
  [0, 0, 0],
  [1, 0, 0],
  [2, 0, 0],
  [3, 0, 0],
] as const;

function cubic(phaseIntervals: number[]): IAutoMovieCurvePrimitive64 {
  return {
    type: "cubicBezier",
    name: "edge",
    closed: false,
    unit: "mm",
    phaseUnit: "normalized",
    phaseIntervals,
    spans: phaseIntervals.map(() => line.map((p) => [...p]) as never),
  } as IAutoMovieCurvePrimitive64;
}

describe("assertCurve64", () => {
  test("admits cubic spans with increasing phase widths", () => {
    assertCurve64(cubic([0.5, 0.5]));
  });

  test("refuses a blank name", () => {
    assert.throws(() => assertCurve64({ ...cubic([1]), name: " " }), /Explicit curve identity/);
  });

  test("refuses a width that does not advance the cumulative phase", () => {
    assert.throws(() => assertCurve64(cubic([1, 0])), /Unresolved parameter partition/);
    assert.throws(() => assertCurve64(cubic([1, 2 ** -60])), /Unresolved parameter partition/);
  });

  test("refuses a width count that differs from the span count", () => {
    assert.throws(
      () => assertCurve64({ ...cubic([1]), phaseIntervals: [0.5, 0.5] } as IAutoMovieCurvePrimitive64),
      /Complete dense coefficients/,
    );
  });

  test("checks an analytic oval's radii and orthonormal axes", () => {
    const oval = {
      type: "analyticOval",
      name: "oval",
      u: [1, 0, 0],
      v: [0, 1, 0],
      radiusU: 2,
      radiusV: 1,
    } as unknown as IAutoMovieCurvePrimitive64;
    assertCurve64(oval);
    assert.throws(() => assertCurve64({ ...oval, radiusV: 0 } as IAutoMovieCurvePrimitive64), /Invalid analytic oval/);
    assert.throws(
      () => assertCurve64({ ...oval, v: [1, 0, 0] } as IAutoMovieCurvePrimitive64),
      /Orthonormal oval axes/,
    );
  });

  test("checks Bernstein degrees, weights and the rational control cache", () => {
    const piece = {
      primitive: "rationalBezier",
      degree: 1,
      homogeneousNumerator: [
        [0, 0, 0],
        [2, 4, 0],
      ],
      weights: [1, 2],
      controls: [
        [0, 0, 0],
        [1, 2, 0],
      ],
    };
    const curve = {
      type: "bernstein",
      name: "rational",
      phaseIntervals: [1],
      pieces: [piece],
    } as unknown as IAutoMovieCurvePrimitive64;
    assertCurve64(curve);
    const with_ = (change: object): IAutoMovieCurvePrimitive64 =>
      ({ ...curve, pieces: [{ ...piece, ...change }] }) as unknown as IAutoMovieCurvePrimitive64;
    assert.throws(() => assertCurve64(with_({ weights: [1, 0] })), /Positive denominator/);
    assert.throws(
      () => assertCurve64(with_({ controls: [[0, 0, 0], [1, 3, 0]] })),
      /Contradictory derived cache/,
    );
    assert.throws(() => assertCurve64(with_({ degree: 2 })), /Complete dense coefficients/);
    assert.throws(() => assertCurve64(with_({ parameterDomain: [0, 2] })), /normalized local domain/);
    assert.throws(() => assertCurve64(with_({ qInterval: [1, 1] })), /Invalid path interval/);
  });

  test("admits a hybrid piece only with a unit axis and coefficients along it", () => {
    const hybrid = (axis: [number, number, number], axisControls: number[]): IAutoMovieCurvePrimitive64 => ({
      type: "bernstein",
      name: "hybrid",
      closed: false,
      unit: "mm",
      phaseUnit: "normalized",
      phaseIntervals: [1],
      pieces: [{ primitive: "rationalPlanePolynomialAxisBezier", degree: 1, homogeneousNumerator: [[1, 0, 0], [0, 1, 0]], weights: [1, 1], axis, axisControls }],
    });
    assert.equal(assertCurve64(hybrid([2 / 3, 1 / 3, 2 / 3], [0, 5])), 1);
    for (const axis of [[0, 0, 2], [0, 0, 1 + 1e-12], [0, 0, 0]] as [number, number, number][])
      assert.throws(() => assertCurve64(hybrid(axis, [0, 5])), /A unit axis required/);
    assert.throws(() => assertCurve64(hybrid([0, 0, 1], [])), /Complete dense coefficients/);
  });

  test("refuses a rational control cache whose quotient is not representable", () => {
    const curve: IAutoMovieCurvePrimitive64 = {
      type: "bernstein",
      name: "subnormal",
      closed: false,
      unit: "mm",
      phaseUnit: "normalized",
      phaseIntervals: [1],
      // 1 / MIN_VALUE overflows, so the cached control cannot be checked.
      pieces: [{ primitive: "rationalBezier", degree: 0, homogeneousNumerator: [[1, 0, 0]], weights: [Number.MIN_VALUE], controls: [[1, 0, 0]] }],
    };
    assert.throws(() => assertCurve64(curve), /Unresolved rational cache quotient/);
  });
});
