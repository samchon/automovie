import type { IAutoMovieBernsteinCurvePiece64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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

  test("evaluates a hybrid piece's Y on its own polynomial row", () => {
    const hybrid = {
      ...(rational as object),
      primitive: "rationalXZPolynomialYBezier",
      polynomialYControls: [0, 3],
    } as unknown as IAutoMovieBernsteinCurvePiece64;
    const { point, derivative } = evaluateBernstein64(hybrid, 0.5);
    assert.equal(point[1], 1.5);
    assert.equal(derivative[1], 3);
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
});
