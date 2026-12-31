import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryBernsteinAlgebra64 } from "./AutoMovieGeometryBernsteinAlgebra64";
import { AutoMovieGeometryBernsteinSubdivision64 } from "./AutoMovieGeometryBernsteinSubdivision64";

describe("AutoMovieGeometryBernsteinSubdivision64", (): void => {
  test("one input scan splits high degrees into independent endpoint and seam controls", () => {
    for (const n of [8, 16]) {
      let reads = 0;
      const points = Array.from({ length: n }, (_, i): AutoMovieVector3Tuple => [i, 2 * i, 0]);
      const source = new Proxy(points, {
        get(row, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(row, key, receiver);
        },
      });
      const [left, right] = AutoMovieGeometryBernsteinSubdivision64.split(source, 0.5);
      assert.equal(reads, n);
      assert.deepEqual(left[n - 1], [(n - 1) / 2, n - 1, 0]);
      assert.deepEqual(right[0], left[n - 1]);
      left[n - 1]![0] = 50;
      assert.equal(right[0]![0], (n - 1) / 2);
      assert.deepEqual(points[0], [0, 0, 0]);
    }
  });

  test("splits, restricts and trisects vector and scalar Bernstein polynomials across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const vec: readonly AutoMovieVector3Tuple[] = [
        [0, 1 * scale, -2 * scale],
        [1 * scale, 4 * scale, 0],
        [3 * scale, -1 * scale, 2 * scale],
        [5 * scale, 2 * scale, 1 * scale],
      ];
      const scalar: readonly number[] = [0, 3 * scale, -1 * scale, 6 * scale];
      const tol: number = 1e-10 * scale + 1e-11;

      // split & splitS at interior t = 0.4 and exact endpoints t = 0, 1
      const [lv, rv] = AutoMovieGeometryBernsteinSubdivision64.split(vec, 0.4);
      assert.deepEqual(lv.at(-1), rv[0]);
      const vFull = AutoMovieGeometryBernsteinAlgebra64.value(vec, 0.4 * 0.7);
      const vLeft = AutoMovieGeometryBernsteinAlgebra64.value(lv, 0.7);
      for (let k: number = 0; k < 3; ++k)
        assert.ok(Math.abs(vFull[k]! - vLeft[k]!) <= tol);

      const [ls0, rs0] = AutoMovieGeometryBernsteinSubdivision64.splitS(scalar, 0);
      assert.deepEqual(rs0, scalar);
      assert.ok(ls0.every((v: number): boolean => v === scalar[0]));
      const [ls1, rs1] = AutoMovieGeometryBernsteinSubdivision64.splitS(scalar, 1);
      assert.deepEqual(ls1, scalar);
      assert.ok(rs1.every((v: number): boolean => v === scalar.at(-1)));

      const [ls, rs] = AutoMovieGeometryBernsteinSubdivision64.splitS(scalar, 0.35);
      assert.ok(Math.abs(ls.at(-1)! - rs[0]!) <= tol);
      assert.ok(
        Math.abs(
          AutoMovieGeometryBernsteinAlgebra64.scalar(rs, 0.5) -
            AutoMovieGeometryBernsteinAlgebra64.scalar(scalar, 0.35 + 0.65 * 0.5),
        ) <= tol,
      );

      // restrict & restrictS on [0.2, 0.8]
      const subV: AutoMovieBernsteinPolynomial64 =
        AutoMovieGeometryBernsteinSubdivision64.restrict(vec, 0.2, 0.8);
      const subS: number[] = AutoMovieGeometryBernsteinSubdivision64.restrictS(
        scalar,
        0.2,
        0.8,
      );
      const vMid = AutoMovieGeometryBernsteinAlgebra64.value(vec, 0.5);
      const subVMid = AutoMovieGeometryBernsteinAlgebra64.value(subV, 0.5);
      for (let k: number = 0; k < 3; ++k)
        assert.ok(Math.abs(vMid[k]! - subVMid[k]!) <= tol);
      assert.ok(
        Math.abs(
          AutoMovieGeometryBernsteinAlgebra64.scalar(scalar, 0.5) -
            AutoMovieGeometryBernsteinAlgebra64.scalar(subS, 0.5),
        ) <= tol,
      );

      // thirds & thirdsS
      const vThirds = AutoMovieGeometryBernsteinSubdivision64.thirds(vec);
      const sThirds = AutoMovieGeometryBernsteinSubdivision64.thirdsS(scalar);
      assert.equal(vThirds.length, 3);
      assert.equal(sThirds.length, 3);
      assert.deepEqual(vThirds[0]!.at(-1), vThirds[1]![0]);
      assert.deepEqual(vThirds[1]!.at(-1), vThirds[2]![0]);
      assert.ok(
        Math.abs(
          AutoMovieGeometryBernsteinAlgebra64.scalar(sThirds[1]!, 0.5) -
            AutoMovieGeometryBernsteinAlgebra64.scalar(scalar, 0.5),
        ) <= tol,
      );
    }

    // Refusals for out-of-range, empty and reversed restriction bounds
    const unit: readonly AutoMovieVector3Tuple[] = [
      [0, 0, 0],
      [1, 0, 0],
    ];
    for (const [a, b] of [
      [-0.1, 0.5],
      [0.5, 0.5],
      [0.6, 0.4],
      [0.2, 1.1],
    ] as const) {
      assert.throws(() =>
        AutoMovieGeometryBernsteinSubdivision64.restrict(unit, a, b),
      );
      assert.throws(() =>
        AutoMovieGeometryBernsteinSubdivision64.restrictS([0, 1], a, b),
      );
    }

    // Endpoint shortcuts (a=0, b=1), tiny subintervals, all three thirds, high-degree splitS, and edit/undo.
    const polyS = [1, -2, 4, -1, 3, 2];
    const polyV: AutoMovieVector3Tuple[] = polyS.map((v, i) => [i, v, -v]);
    let sReads = 0;
    const pPolyS = new Proxy(polyS, {
      get(r, k, rec) {
        if (typeof k === "string" && /^\d+$/.test(k)) ++sReads;
        return Reflect.get(r, k, rec);
      },
    });
    assert.deepEqual(AutoMovieGeometryBernsteinSubdivision64.restrictS(pPolyS, 0, 1), polyS);
    assert.equal(sReads, polyS.length);
    const tinyS = AutoMovieGeometryBernsteinSubdivision64.restrictS(polyS, 0.999, 1);
    assert.ok(
      Math.abs(
        AutoMovieGeometryBernsteinAlgebra64.scalar(tinyS, 0.5) -
          AutoMovieGeometryBernsteinAlgebra64.scalar(polyS, 0.9995),
      ) <= 1e-12,
    );
    const tinyV = AutoMovieGeometryBernsteinSubdivision64.restrict(polyV, 0, 0.001);
    for (let k = 0; k < 3; ++k)
      assert.ok(
        Math.abs(
          AutoMovieGeometryBernsteinAlgebra64.value(tinyV, 0.5)[k]! -
            AutoMovieGeometryBernsteinAlgebra64.value(polyV, 0.0005)[k]!,
        ) <= 1e-12,
      );

    // All three thirds of vector and scalar polynomials agree with parent curve at interior samples.
    const v3 = AutoMovieGeometryBernsteinSubdivision64.thirds(polyV);
    const s3 = AutoMovieGeometryBernsteinSubdivision64.thirdsS(polyS);
    assert.ok(Math.abs(s3[0]!.at(-1)! - s3[1]![0]!) <= 1e-12);
    assert.ok(Math.abs(s3[1]!.at(-1)! - s3[2]![0]!) <= 1e-12);
    for (let piece = 0; piece < 3; ++piece) {
      const u = (piece + 0.4) / 3;
      assert.ok(
        Math.abs(
          AutoMovieGeometryBernsteinAlgebra64.scalar(s3[piece]!, 0.4) -
            AutoMovieGeometryBernsteinAlgebra64.scalar(polyS, u),
        ) <= 1e-11,
      );
      const pv = AutoMovieGeometryBernsteinAlgebra64.value(v3[piece]!, 0.4);
      const parent = AutoMovieGeometryBernsteinAlgebra64.value(polyV, u);
      for (let k = 0; k < 3; ++k) assert.ok(Math.abs(pv[k]! - parent[k]!) <= 1e-11);
    }

    // High-degree splitS seam agreement and edit/undo parity.
    const [hl, hr] = AutoMovieGeometryBernsteinSubdivision64.splitS(polyS, 0.6);
    assert.ok(Math.abs(hl.at(-1)! - hr[0]!) <= 1e-12);
    polyS[2] = 99;
    assert.notDeepEqual(AutoMovieGeometryBernsteinSubdivision64.restrictS(polyS, 0.2, 0.8), AutoMovieGeometryBernsteinSubdivision64.restrictS([1, -2, 4, -1, 3, 2], 0.2, 0.8));
    polyS[2] = 4;
    assert.deepEqual(AutoMovieGeometryBernsteinSubdivision64.restrictS(polyS, 0.2, 0.8), AutoMovieGeometryBernsteinSubdivision64.restrictS([1, -2, 4, -1, 3, 2], 0.2, 0.8));
  });
});
