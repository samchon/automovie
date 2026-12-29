import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBernsteinCurvePiece64 } from "@automovie/interface";

import { evaluateBernstein64 } from "./evaluateBernstein64";

const line = {
  primitive: "polynomialBezier",
  degree: 3,
  controls: [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [3, 0, 0],
  ],
} as IAutoMovieBernsteinCurvePiece64;

// x(t) = 2t / (1 + t): numerators 0 and 2 over weights 1 and 2.
const rational = {
  primitive: "rationalBezier",
  degree: 1,
  homogeneousNumerator: [
    [0, 0, 0],
    [2, 0, 0],
  ],
  weights: [1, 2],
} as unknown as IAutoMovieBernsteinCurvePiece64;

describe("evaluateBernstein64", () => {
  test("evaluates a polynomial piece and its derivative per unit t", () => {
    assert.deepEqual(evaluateBernstein64(line, 0.5), { point: [1.5, 0, 0], derivative: [3, 0, 0] });
    assert.deepEqual(evaluateBernstein64(line, 1), { point: [3, 0, 0], derivative: [3, 0, 0] });
  });

  test("has zero derivative at degree zero", () => {
    const point = { primitive: "polynomialBezier", degree: 0, controls: [[4, 5, 6]] } as IAutoMovieBernsteinCurvePiece64;
    assert.deepEqual(evaluateBernstein64(point, 0.3), { point: [4, 5, 6], derivative: [0, 0, 0] });
  });

  test("applies the quotient rule to a rational piece", () => {
    // x(1/2) = 2/3 and x'(t) = 2 / (1 + t)^2 = 8/9.
    const { point, derivative } = evaluateBernstein64(rational, 0.5);
    assert.ok(Math.abs(point[0] - 2 / 3) < 1e-15);
    assert.ok(Math.abs(derivative[0] - 8 / 9) < 1e-15);
  });

  test("evaluates a hybrid piece on its own polynomial row along any axis", () => {
    const hybrid = {
      ...(rational as object),
      primitive: "rationalPlanePolynomialAxisBezier",
      axis: [0, 1, 0],
      axisControls: [0, 3],
    } as unknown as IAutoMovieBernsteinCurvePiece64;
    const { point, derivative } = evaluateBernstein64(hybrid, 0.5);
    assert.equal(point[1], 1.5);
    assert.equal(derivative[1], 3);
    // Across the axis the piece stays rational; along it only the row counts.
    const axis = [Math.SQRT1_2, 0, Math.SQRT1_2] as const;
    const slanted = evaluateBernstein64({ ...hybrid, axis } as IAutoMovieBernsteinCurvePiece64, 0.5);
    const base = evaluateBernstein64(rational, 0.5);
    for (const [value, plain, along] of [
      [slanted.point, base.point, 1.5],
      [slanted.derivative, base.derivative, 3],
    ] as const) {
      assert.ok(Math.abs((value[0] + value[2]) * Math.SQRT1_2 - along) < 1e-15);
      assert.ok(Math.abs(value[0] - value[2] - (plain[0] - plain[2])) < 1e-15);
      assert.equal(value[1], plain[1]);
    }
    assert.throws(
      () => evaluateBernstein64({ ...hybrid, axis: [0, 2, 0] } as IAutoMovieBernsteinCurvePiece64, 0.5),
      /unit axis/,
    );
  });

  test("refuses an invalid parameter, degree, domain or interval", () => {
    assert.throws(() => evaluateBernstein64(line, 1.5), /Invalid Bernstein degree or local parameter/);
    assert.throws(() => evaluateBernstein64({ ...line, degree: 2 } as IAutoMovieBernsteinCurvePiece64, 0.5), /Declared degree disagrees/);
    assert.throws(
      () => evaluateBernstein64({ ...line, parameterDomain: [0, 2] } as IAutoMovieBernsteinCurvePiece64, 0.5),
      /normalized local domain/,
    );
    assert.throws(
      () => evaluateBernstein64({ ...line, qInterval: [2, 1] } as IAutoMovieBernsteinCurvePiece64, 0.5),
      /Invalid physical path interval/,
    );
  });

  test("refuses a nonpositive weight and a contradictory cache", () => {
    assert.throws(
      () => evaluateBernstein64({ ...(rational as object), weights: [1, 0] } as unknown as IAutoMovieBernsteinCurvePiece64, 0.5),
      /positive Bernstein denominator/,
    );
    assert.throws(
      () =>
        evaluateBernstein64(
          { ...(rational as object), controls: [[0, 0, 0], [2, 0, 0]] } as unknown as IAutoMovieBernsteinCurvePiece64,
          0.5,
        ),
      /Derived cache contradicts/,
    );
  });

  test("keeps a polynomial whose huge controls cancel representable", () => {
    const cancelling: IAutoMovieBernsteinCurvePiece64 = {
      primitive: "polynomialBezier",
      degree: 2,
      controls: [
        [1e308, 0, 0],
        [-1e308, 0, 0],
        [1e308, 0, 0],
      ],
    };
    assert.deepStrictEqual(evaluateBernstein64(cancelling, 0.5), { point: [0, 0, 0], derivative: [0, 0, 0] });
  });

  test("leaves a rational piece's value unchanged under a common weight scale and refuses an underflowing one", () => {
    const scaled = (scale: number): IAutoMovieBernsteinCurvePiece64 => ({
      primitive: "rationalBezier",
      degree: 1,
      homogeneousNumerator: [
        [0, 0, 0],
        [2 * scale, 0, 0],
      ],
      weights: [scale, 2 * scale],
      controls: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    });
    for (const scale of [1, 1e200]) {
      const { point, derivative } = evaluateBernstein64(scaled(scale), 0.5);
      assert.ok(Math.abs(point[0] - 2 / 3) <= 1e-15 && Math.abs(derivative[0] - 8 / 9) <= 1e-15, `${scale}: ${point} ${derivative}`);
    }
    assert.throws(() => evaluateBernstein64(scaled(1e-200), 0.5), /Unresolved product underflow/);
  });

  test("refuses a rational cache whose quotient is not representable", () => {
    const subnormal: IAutoMovieBernsteinCurvePiece64 = {
      primitive: "rationalBezier",
      degree: 0,
      homogeneousNumerator: [[1, 0, 0]],
      weights: [Number.MIN_VALUE],
      controls: [[1, 0, 0]],
    };
    assert.throws(() => evaluateBernstein64(subnormal, 0), /Unresolved rational cache quotient/);
  });

  test("refuses a derivative beyond binary64", () => {
    const steep = {
      primitive: "polynomialBezier",
      degree: 1,
      controls: [
        [-Number.MAX_VALUE, 0, 0],
        [Number.MAX_VALUE, 0, 0],
      ],
    } as IAutoMovieBernsteinCurvePiece64;
    assert.throws(() => evaluateBernstein64(steep, 0.25), /must remain finite/);
  });

  test("reads each Bernstein control once using single-pass de Casteljau value and derivative (NM11)", () => {
    let controlReads: number = 0;
    const rawControls: readonly [number, number, number][] = [
      [0, 1, -2],
      [1, 3, 0],
      [2, -1, 4],
      [3, 2, 1],
    ];
    const trackedControls = new Proxy(rawControls, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) controlReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    const piece: IAutoMovieBernsteinCurvePiece64 = {
      primitive: "polynomialBezier",
      degree: 3,
      controls: trackedControls,
    };
    const res = evaluateBernstein64(piece, 0.4);
    // Exact cubic value & derivative at t = 0.4.
    const t: number = 0.4;
    const s: number = 1 - t;
    for (let k: number = 0; k < 3; ++k) {
      const c0 = rawControls[0]![k]!;
      const c1 = rawControls[1]![k]!;
      const c2 = rawControls[2]![k]!;
      const c3 = rawControls[3]![k]!;
      const expectedP =
        s * s * s * c0 + 3 * s * s * t * c1 + 3 * s * t * t * c2 + t * t * t * c3;
      const expectedD =
        3 * (s * s * (c1 - c0) + 2 * s * t * (c2 - c1) + t * t * (c3 - c2));
      assert.ok(Math.abs(res.point[k]! - expectedP) <= 1e-13, `p[${k}]`);
      assert.ok(Math.abs(res.derivative[k]! - expectedD) <= 1e-13, `d[${k}]`);
    }
    assert.ok(
      controlReads <= 4,
      `expected <= 4 control tuple reads, got ${controlReads}`,
    );
  });
});

test("nested Bernstein reads leave the outer control rows intact", () => {
  for (const count of [8, 16]) {
    const controls = Array.from({ length: count }, (_, i): [number, number, number] => [i, i, i]);
    let reads = 0;
    const tracked = new Proxy(controls, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        if (key === "2") evaluateBernstein64(rational, 0.5);
        return Reflect.get(target, key, receiver);
      },
    });
    const piece: IAutoMovieBernsteinCurvePiece64 = {
      primitive: "polynomialBezier", degree: count - 1, controls: tracked,
    };
    for (const t of [0, 0.5, 1, 0]) {
      const { point, derivative } = evaluateBernstein64(piece, t);
      assert.deepEqual(point, Array(3).fill(t * (count - 1)));
      assert.deepEqual(derivative, Array(3).fill(count - 1));
    }
    assert.equal(reads, 4 * count);
  }
});
