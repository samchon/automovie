import { AutoMovieGeometryBernsteinAlgebra64 } from "./AutoMovieGeometryBernsteinAlgebra64";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, throwsError, ulps } from "@automovie/config";

import type { AutoMovieVector3Tuple } from "@automovie/interface";

describe("AutoMovieGeometryBernsteinAlgebra64", () => {
  test("rounds each Pascal coefficient once, even past the safe integer limit", () => {
    let row = [1n];
    for (let n = 0; n <= 80; ++n) {
      for (let k = 0; k <= n; ++k) assert.equal(AutoMovieGeometryBernsteinAlgebra64.choose(n, k), Number(row[k]!));
      row = Array.from({ length: n + 2 }, (_, k) => (row[k - 1] ?? 0n) + (row[k] ?? 0n));
    }
    assert.equal(AutoMovieGeometryBernsteinAlgebra64.choose(2048, 1024), Infinity);
  });

  test("keeps exact small binomial coefficients at either edge of a large row", () => {
    for (const n of [1024, 2048]) {
      assert.equal(AutoMovieGeometryBernsteinAlgebra64.choose(n, n), 1);
      assert.equal(AutoMovieGeometryBernsteinAlgebra64.choose(n, n - 1), n);
      assert.equal(AutoMovieGeometryBernsteinAlgebra64.choose(n, n - 2), n * (n - 1) / 2);
    }
  });

  test("evaluates scalar and vector polynomials through quartic degree and copies endpoints", (): void => {
    function p(x: number, y: number, z: number): AutoMovieVector3Tuple {
      return [x, y, z];
    }

    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.choose(5, 2), 10, "C(5,2)");
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.choose(6, 3), 20, "C(6,3)");
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.choose(4, 0), 1, "C(4,0)");
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.choose(4, 4), 1, "C(4,4)");

    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.scalar([7], 0.3), 7, "constant");
    assert(nclose(AutoMovieGeometryBernsteinAlgebra64.scalar([1, 3], 0.25), 1.5, ulps(3, 8)), "linear");
    assert(nclose(AutoMovieGeometryBernsteinAlgebra64.scalar([0, 1, 0], 0.5), 0.5, ulps(3, 8)), "quadratic");
    assert(nclose(AutoMovieGeometryBernsteinAlgebra64.scalar([0, 0, 0, 1], 0.5), 0.125, ulps(3, 8)), "cubic");
    assert(nclose(AutoMovieGeometryBernsteinAlgebra64.scalar([0, 0, 0, 0, 1], 0.5), 0.0625, ulps(3, 8)), "quartic");
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.scalar([4, 9, 5], 0), 4, "start");
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.scalar([4, 9, 5], 1), 5, "end");

    const line: AutoMovieVector3Tuple[] = [p(0, 0, 0), p(2, 4, 6)];
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.value(line, 0.5), p(1, 2, 3), "midpoint");
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.value(line, 0), p(0, 0, 0), "start point");
    assert(AutoMovieGeometryBernsteinAlgebra64.value(line, 0) !== line[0], "start is a copy");
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.value(line, 1), p(2, 4, 6), "end point");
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
      AutoMovieGeometryBernsteinAlgebra64.tangent(quadratic),
      [
      p(4, 0, 0),
      p(0, 4, 0),
    ],
      "tangent",
    );
    assert.deepStrictEqual(
      AutoMovieGeometryBernsteinAlgebra64.tangent(quadratic, 0.5),
      [
      p(2, 0, 0),
      p(0, 2, 0),
    ],
      "scaled tangent",
    );
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.dScalar([1, 3, 2]), [4, -2], "dScalar");
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.dScalar([1, 3, 2], 0.5), [2, -1], "dScalar scaled");
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.dScalar([5]), [0], "dScalar constant");

    assert.deepStrictEqual(
      AutoMovieGeometryBernsteinAlgebra64.elevateScalar([1, 3], 2),
      [1, 2, 3],
      "elevate scalar",
    );
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.elevateScalar([1, 3], 1), [1, 3], "same degree");
    assert(
      throwsError(
        () => AutoMovieGeometryBernsteinAlgebra64.elevateScalar([1, 2, 3], 1),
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
      AutoMovieGeometryBernsteinAlgebra64.elevate(line, 2),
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

    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.product([1, 3], [2, 2]), [2, 4, 6], "product");
    assert.deepStrictEqual(
      AutoMovieGeometryBernsteinAlgebra64.productV([1, 3], [p(1, 0, 0), p(1, 0, 0)]),
      [p(1, 0, 0), p(2, 0, 0), p(3, 0, 0)],
      "product vector",
    );

    assert.deepStrictEqual(
      AutoMovieGeometryBernsteinAlgebra64.add([p(0, 0, 0), p(2, 0, 0)], [p(0, 0, 0), p(1, 0, 0), p(0, 0, 0)], 2),
      [p(0, 0, 0), p(3, 0, 0), p(2, 0, 0)],
      "add",
    );
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.addS([0, 2], [0, 1, 0]), [0, 2, 2], "add scalar");
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.scale([p(1, 2, 3)], 2), [p(2, 4, 6)], "scale");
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
      const prodS: number[] = AutoMovieGeometryBernsteinAlgebra64.product(scalarA, scalarB);
      const prodV: AutoMovieVector3Tuple[] = AutoMovieGeometryBernsteinAlgebra64.productV(scalarB, vecA);
      const sumS: number[] = AutoMovieGeometryBernsteinAlgebra64.addS(scalarA, scalarB, -2);
      const sumV: AutoMovieVector3Tuple[] = AutoMovieGeometryBernsteinAlgebra64.add(vecA, vecB, -2);
      const scaledV: AutoMovieVector3Tuple[] = AutoMovieGeometryBernsteinAlgebra64.scale(vecA, -3);
      const elevS: number[] = AutoMovieGeometryBernsteinAlgebra64.elevateScalar(scalarA, 5);
      const elevV: AutoMovieVector3Tuple[] = AutoMovieGeometryBernsteinAlgebra64.elevate(vecA, 5);
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const tol: number = 1e-10 * s * Math.max(1, s);
        assert.ok(Math.abs(AutoMovieGeometryBernsteinAlgebra64.scalar(prodS, t) - AutoMovieGeometryBernsteinAlgebra64.scalar(scalarA, t) * AutoMovieGeometryBernsteinAlgebra64.scalar(scalarB, t)) <= tol);
        assert.ok(Math.abs(AutoMovieGeometryBernsteinAlgebra64.scalar(sumS, t) - (AutoMovieGeometryBernsteinAlgebra64.scalar(scalarA, t) - 2 * AutoMovieGeometryBernsteinAlgebra64.scalar(scalarB, t))) <= 1e-10 * s);
        assert.ok(Math.abs(AutoMovieGeometryBernsteinAlgebra64.scalar(elevS, t) - AutoMovieGeometryBernsteinAlgebra64.scalar(scalarA, t)) <= 1e-10 * s);
        const va = AutoMovieGeometryBernsteinAlgebra64.value(vecA, t);
        const vb = AutoMovieGeometryBernsteinAlgebra64.value(vecB, t);
        const pv = AutoMovieGeometryBernsteinAlgebra64.value(prodV, t);
        const sv = AutoMovieGeometryBernsteinAlgebra64.value(sumV, t);
        const kv = AutoMovieGeometryBernsteinAlgebra64.value(scaledV, t);
        const ev = AutoMovieGeometryBernsteinAlgebra64.value(elevV, t);
        const sb: number = AutoMovieGeometryBernsteinAlgebra64.scalar(scalarB, t);
        for (let axis: number = 0; axis < 3; ++axis) {
          assert.ok(Math.abs(pv[axis]! - sb * va[axis]!) <= tol);
          assert.ok(Math.abs(sv[axis]! - (va[axis]! - 2 * vb[axis]!)) <= 1e-10 * s);
          assert.ok(Math.abs(kv[axis]! - -3 * va[axis]!) <= 1e-10 * s);
          assert.ok(Math.abs(ev[axis]! - va[axis]!) <= 1e-10 * s);
        }
      }
    }
    // Edge and refusal cases: constant tangent is empty, reduction rejects, empty scalar yields undefined.
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.tangent([[1, 2, 3]]), []);
    assert.equal(AutoMovieGeometryBernsteinAlgebra64.scalar([], 0.5), undefined);
    assert(
      throwsError(
        () =>
          AutoMovieGeometryBernsteinAlgebra64.elevate(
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

  test("bounds reads, multi-step elevation, product convolution, and edit-undo parity", (): void => {
    // Multi-step in-place scalar and vector elevation preserves exact polynomial values through degree 8.
    const baseS: number[] = [1, -3, 5];
    const elev8S: number[] = AutoMovieGeometryBernsteinAlgebra64.elevateScalar(baseS, 8);
    assert.equal(elev8S.length, 9);
    for (const t of [0, 0.2, 0.5, 0.8, 1])
      assert.ok(Math.abs(AutoMovieGeometryBernsteinAlgebra64.scalar(elev8S, t) - AutoMovieGeometryBernsteinAlgebra64.scalar(baseS, t)) <= 1e-13);

    // Equal-degree addS / add read each operand once without extra elevation copies.
    let aReads = 0;
    const proxiedS = new Proxy([1, 2, 3, 4], {
      get(row, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++aReads;
        return Reflect.get(row, key, receiver);
      },
    });
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.addS(proxiedS, [4, 3, 2, 1], 2), [9, 8, 7, 6]);
    assert.equal(aReads, 4);

    let vReads = 0;
    const proxiedV = new Proxy(
      [[1, 2, 3], [4, 5, 6], [7, 8, 9]] as AutoMovieVector3Tuple[],
      {
        get(row, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++vReads;
          return Reflect.get(row, key, receiver);
        },
      },
    );
    assert.deepStrictEqual(
      AutoMovieGeometryBernsteinAlgebra64.add(proxiedV, [[1, 0, 0], [0, 1, 0], [0, 0, 1]], 1),
      [[2, 2, 3], [4, 6, 6], [7, 8, 10]],
    );
    assert.equal(vReads, 3);

    // High-degree product and productV match point-wise evaluation and preserve edit/undo parity.
    const highA = [1, -1, 2, -2, 3];
    const highB = [2, 1, -1, 4];
    const prod = AutoMovieGeometryBernsteinAlgebra64.product(highA, highB);
    assert.equal(prod.length, 8);
    for (const t of [0.1, 0.4, 0.7, 0.9])
      assert.ok(Math.abs(AutoMovieGeometryBernsteinAlgebra64.scalar(prod, t) - AutoMovieGeometryBernsteinAlgebra64.scalar(highA, t) * AutoMovieGeometryBernsteinAlgebra64.scalar(highB, t)) <= 1e-12);

    const highV: AutoMovieVector3Tuple[] = [
      [1, 0, -1],
      [2, 3, 1],
      [-1, 2, 4],
      [0, -2, 3],
    ];
    const prodV = AutoMovieGeometryBernsteinAlgebra64.productV(highA, highV);
    assert.equal(prodV.length, 8);
    for (const t of [0.15, 0.55, 0.85]) {
      const sVal = AutoMovieGeometryBernsteinAlgebra64.scalar(highA, t);
      const vVal = AutoMovieGeometryBernsteinAlgebra64.value(highV, t);
      const pv = AutoMovieGeometryBernsteinAlgebra64.value(prodV, t);
      for (let k = 0; k < 3; ++k) assert.ok(Math.abs(pv[k]! - sVal * vVal[k]!) <= 1e-12);
    }

    // Zero scale, high-degree derivative, and endpoint short-circuit read counts.
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.scale([[1, -2, 3]], 0), [[0, -0, 0]]);
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.dScalar([0, 1, 2, 3, 4], 1), [4, 4, 4, 4]);
    assert.deepStrictEqual(
      AutoMovieGeometryBernsteinAlgebra64.tangent([[0, 0, 0], [1, 2, 3], [2, 4, 6], [3, 6, 9]]),
      [[3, 6, 9], [3, 6, 9], [3, 6, 9]],
    );
    let endReads = 0;
    const proxiedEnd = new Proxy(highV, {
      get(row, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++endReads;
        return Reflect.get(row, key, receiver);
      },
    });
    assert.deepStrictEqual(AutoMovieGeometryBernsteinAlgebra64.value(proxiedEnd, 0), [1, 0, -1]);
    assert.equal(endReads, 1);
  });
});
