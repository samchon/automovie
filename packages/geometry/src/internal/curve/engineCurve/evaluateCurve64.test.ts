import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBernsteinCurvePiece64, IAutoMovieCurvePrimitive64 } from "@automovie/interface";

import { evaluateCurve64 } from "./evaluateCurve64";

const OVAL = {
  type: "analyticOval",
  name: "circle",
  closed: true,
  unit: "mm",
  phaseUnit: "turn",
  center: [0, 0, 0],
  u: [1, 0, 0],
  v: [0, 1, 0],
  radiusU: 1,
  radiusV: 1,
} satisfies IAutoMovieCurvePrimitive64;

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

  test("selects the following Bernstein piece at a normalized seam", () => {
    const piece: IAutoMovieBernsteinCurvePiece64 = { primitive: "polynomialBezier", degree: 1, controls: [[0, 0, 0], [1, 0, 0]] };
    const seam: IAutoMovieCurvePrimitive64 = {
      type: "bernstein",
      name: "seam",
      closed: false,
      unit: "mm",
      phaseUnit: "normalized",
      phaseIntervals: [0.25, 0.75],
      pieces: [piece, { ...piece, controls: [[1, 0, 0], [1, 2, 0]] }],
    };
    assert.deepStrictEqual(
      [evaluateCurve64(seam, 0.25), evaluateCurve64(seam, 1)],
      [
        { point: [1, 0, 0], tangentPerParameter: [0, 2 / 0.75, 0] },
        { point: [1, 2, 0], tangentPerParameter: [0, 2 / 0.75, 0] },
      ],
    );
  });

  test("admits the selected rational piece once for an evaluation", () => {
    let reads: number = 0;
    const weights: number[] = new Proxy([1, 2, 1], {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) reads += 1;
        return Reflect.get(target, key, receiver);
      },
    });
    const arc: IAutoMovieCurvePrimitive64 = {
      type: "bernstein",
      name: "arc",
      closed: false,
      unit: "mm",
      phaseUnit: "normalized",
      phaseIntervals: [1],
      pieces: [{ primitive: "rationalBezier", degree: 2, homogeneousNumerator: [[1, 0, 0], [2, 2, 0], [0, 1, 0]], weights }],
    };
    // At the middle the numerator is (5 / 4, 5 / 4) over 3 / 2.
    const { point } = evaluateCurve64(arc, 0.5);
    [5 / 6, 5 / 6, 0].forEach((value, axis) => assert.ok(Math.abs(point[axis]! - value) <= 1e-15, `${point}`));
    // One read of the three weights admits them and one evaluates them.
    assert.equal(reads, 6);
  });

  test("refuses a negative or out-of-chart parameter", () => {
    assert.throws(() => evaluateCurve64(polyline, -1), /nonnegative curve parameter/);
    assert.throws(() => evaluateCurve64(polyline, 4), /Unresolved parameter partition/);
    assert.throws(() => evaluateCurve64(OVAL, -1), /nonnegative curve parameter/);
  });

  test("refuses a phase-scaled tangent or oval point beyond binary64", () => {
    const line: IAutoMovieCurvePrimitive64 = {
      type: "bernstein",
      name: "line",
      closed: false,
      unit: "mm",
      phaseUnit: "normalized",
      phaseIntervals: [Number.MIN_VALUE],
      pieces: [{ primitive: "polynomialBezier", degree: 1, controls: [[0, 0, 0], [1, 0, 0]] }],
    };
    assert.throws(() => evaluateCurve64(line, 0), /tangent per parameter must remain finite/);
    assert.throws(() => evaluateCurve64({ ...OVAL, center: [1e308, 0, 0], radiusU: 1e308 }, 0), /oval point and tangent must remain finite/);
  });

  test("reads only the located cubicBezier span instead of mapping all spans (NM69)", () => {
    const count: number = 200;
    const spansRaw = Array.from({ length: count }, (_: unknown, i: number) => [
      [i, 0, 0],
      [i + 1 / 3, 0, 0],
      [i + 2 / 3, 0, 0],
      [i + 1, 0, 0],
    ] as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]]);
    let spanReads: number = 0;
    const spans = new Proxy(spansRaw, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) spanReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    const longCurve: IAutoMovieCurvePrimitive64 = {
      type: "cubicBezier",
      name: "long-cubic",
      closed: false,
      unit: "mm",
      phaseUnit: "mm",
      phaseIntervals: new Array<number>(count).fill(1),
      spans,
    };
    const res = evaluateCurve64(longCurve, 100.5);
    assert.ok(Math.abs(res.point[0] - 100.5) <= 1e-12);
    assert.ok(Math.abs(res.tangentPerParameter[0] - 1) <= 1e-12);
    assert.ok(
      spanReads <= 2,
      `expected <= 2 span reads for 1-point query on 200-span curve, got ${spanReads}`,
    );
  });
});
