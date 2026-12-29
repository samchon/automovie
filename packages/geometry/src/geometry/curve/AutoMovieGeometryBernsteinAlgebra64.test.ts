import { AutoMovieGeometryBernsteinAlgebra64 as B } from "./AutoMovieGeometryBernsteinAlgebra64";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, throwsError, ulps } from "@automovie/config";

import type { AutoMovieVector3Tuple } from "@automovie/interface";

describe("AutoMovieGeometryBernsteinAlgebra64", () => {
  test("evaluates scalar and vector polynomials through quartic degree and copies endpoints", (): void => {
    function p(x: number, y: number, z: number): AutoMovieVector3Tuple {
      return [x, y, z];
    }

    assert.deepStrictEqual(B.choose(5, 2), 10, "C(5,2)");
    assert.deepStrictEqual(B.choose(6, 3), 20, "C(6,3)");
    assert.deepStrictEqual(B.choose(4, 0), 1, "C(4,0)");
    assert.deepStrictEqual(B.choose(4, 4), 1, "C(4,4)");

    assert.deepStrictEqual(B.scalar([7], 0.3), 7, "constant");
    assert(nclose(B.scalar([1, 3], 0.25), 1.5, ulps(3, 8)), "linear");
    assert(nclose(B.scalar([0, 1, 0], 0.5), 0.5, ulps(3, 8)), "quadratic");
    assert(nclose(B.scalar([0, 0, 0, 1], 0.5), 0.125, ulps(3, 8)), "cubic");
    assert(nclose(B.scalar([0, 0, 0, 0, 1], 0.5), 0.0625, ulps(3, 8)), "quartic");
    assert.deepStrictEqual(B.scalar([4, 9, 5], 0), 4, "start");
    assert.deepStrictEqual(B.scalar([4, 9, 5], 1), 5, "end");

    const line: AutoMovieVector3Tuple[] = [p(0, 0, 0), p(2, 4, 6)];
    assert.deepStrictEqual(B.value(line, 0.5), p(1, 2, 3), "midpoint");
    assert.deepStrictEqual(B.value(line, 0), p(0, 0, 0), "start point");
    assert(B.value(line, 0) !== line[0], "start is a copy");
    assert.deepStrictEqual(B.value(line, 1), p(2, 4, 6), "end point");
  });

  test("differentiates and elevates scalar and vector coefficients without changing the curve", (): void => {
    function p(x: number, y: number, z: number): AutoMovieVector3Tuple {
      return [x, y, z];
    }

    const line: AutoMovieVector3Tuple[] = [p(0, 0, 0), p(2, 4, 6)];

    const quadratic: AutoMovieVector3Tuple[] = [
      p(0, 0, 0),
      p(2, 0, 0),
      p(2, 2, 0),
    ];
    assert.deepStrictEqual(
      B.tangent(quadratic),
      [
      p(4, 0, 0),
      p(0, 4, 0),
    ],
      "tangent",
    );
    assert.deepStrictEqual(
      B.tangent(quadratic, 0.5),
      [
      p(2, 0, 0),
      p(0, 2, 0),
    ],
      "scaled tangent",
    );
    assert.deepStrictEqual(B.dScalar([1, 3, 2]), [4, -2], "dScalar");
    assert.deepStrictEqual(B.dScalar([1, 3, 2], 0.5), [2, -1], "dScalar scaled");
    assert.deepStrictEqual(B.dScalar([5]), [0], "dScalar constant");

    assert.deepStrictEqual(
      B.elevateScalar([1, 3], 2),
      [1, 2, 3],
      "elevate scalar",
    );
    assert.deepStrictEqual(B.elevateScalar([1, 3], 1), [1, 3], "same degree");
    assert(
      throwsError(
        () => B.elevateScalar([1, 2, 3], 1),
        "Degree reduction is not an elevation",
      ),
      "reduction",
    );
    assert.equal(
      throwsError(
        () => {
          throw new TypeError("unrelated");
        },
        "Degree reduction is not an elevation",
      ),
      false,
      "unrelated TypeError must not match elevation refusal",
    );
    assert.deepStrictEqual(
      B.elevate(line, 2),
      [
      p(0, 0, 0),
      p(1, 2, 3),
      p(2, 4, 6),
    ],
      "elevate vector",
    );
  });

  test("scales, adds and multiplies coefficients at the resulting degree", (): void => {
    function p(x: number, y: number, z: number): AutoMovieVector3Tuple {
      return [x, y, z];
    }

    assert.deepStrictEqual(B.product([1, 3], [2, 2]), [2, 4, 6], "product");
    assert.deepStrictEqual(
      B.productV([1, 3], [p(1, 0, 0), p(1, 0, 0)]),
      [p(1, 0, 0), p(2, 0, 0), p(3, 0, 0)],
      "product vector",
    );

    assert.deepStrictEqual(
      B.add([p(0, 0, 0), p(2, 0, 0)], [p(0, 0, 0), p(1, 0, 0), p(0, 0, 0)], 2),
      [p(0, 0, 0), p(3, 0, 0), p(2, 0, 0)],
      "add",
    );
    assert.deepStrictEqual(B.addS([0, 2], [0, 1, 0]), [0, 2, 2], "add scalar");
    assert.deepStrictEqual(B.scale([p(1, 2, 3)], 2), [p(2, 4, 6)], "scale");
  });

  test("preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases", (): void => {
    for (const s of [1e-3, 1, 1e3]) {
      const scalarA: readonly number[] = [1 * s, -2 * s, 4 * s];
      const scalarB: readonly number[] = [-3 * s, 5 * s];
      const vecA: readonly AutoMovieVector3Tuple[] = [
        [1 * s, -1 * s, 2 * s],
        [3 * s, 2 * s, -4 * s],
        [-2 * s, 5 * s, 1 * s],
      ];
      const vecB: readonly AutoMovieVector3Tuple[] = [
        [-1 * s, 4 * s, 0],
        [2 * s, -3 * s, 6 * s],
      ];
      const prodS: number[] = B.product(scalarA, scalarB);
      const prodV: AutoMovieVector3Tuple[] = B.productV(scalarB, vecA);
      const sumS: number[] = B.addS(scalarA, scalarB, -2);
      const sumV: AutoMovieVector3Tuple[] = B.add(vecA, vecB, -2);
      const scaledV: AutoMovieVector3Tuple[] = B.scale(vecA, -3);
      const elevS: number[] = B.elevateScalar(scalarA, 5);
      const elevV: AutoMovieVector3Tuple[] = B.elevate(vecA, 5);
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const tol: number = 1e-10 * s * Math.max(1, s);
        assert.ok(Math.abs(B.scalar(prodS, t) - B.scalar(scalarA, t) * B.scalar(scalarB, t)) <= tol);
        assert.ok(Math.abs(B.scalar(sumS, t) - (B.scalar(scalarA, t) - 2 * B.scalar(scalarB, t))) <= 1e-10 * s);
        assert.ok(Math.abs(B.scalar(elevS, t) - B.scalar(scalarA, t)) <= 1e-10 * s);
        const va = B.value(vecA, t);
        const vb = B.value(vecB, t);
        const pv = B.value(prodV, t);
        const sv = B.value(sumV, t);
        const kv = B.value(scaledV, t);
        const ev = B.value(elevV, t);
        const sb: number = B.scalar(scalarB, t);
        for (let axis: number = 0; axis < 3; ++axis) {
          assert.ok(Math.abs(pv[axis]! - sb * va[axis]!) <= tol);
          assert.ok(Math.abs(sv[axis]! - (va[axis]! - 2 * vb[axis]!)) <= 1e-10 * s);
          assert.ok(Math.abs(kv[axis]! - -3 * va[axis]!) <= 1e-10 * s);
          assert.ok(Math.abs(ev[axis]! - va[axis]!) <= 1e-10 * s);
        }
      }
    }
    // Edge and refusal cases: constant tangent is empty, reduction rejects, empty scalar yields undefined.
    assert.deepStrictEqual(B.tangent([[1, 2, 3]]), []);
    assert.equal(B.scalar([], 0.5), undefined);
    assert(
      throwsError(
        () =>
          B.elevate(
            [
              [0, 0, 0],
              [1, 0, 0],
              [2, 0, 0],
            ],
            1,
          ),
        "Degree reduction is not an elevation",
      ),
      "vector reduction",
    );
  });
});
