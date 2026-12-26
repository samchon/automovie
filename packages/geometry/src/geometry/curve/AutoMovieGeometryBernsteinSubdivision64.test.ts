import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryBernsteinAlgebra64 } from "./AutoMovieGeometryBernsteinAlgebra64";
import { AutoMovieGeometryBernsteinSubdivision64 } from "./AutoMovieGeometryBernsteinSubdivision64";

describe("AutoMovieGeometryBernsteinSubdivision64", (): void => {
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

    // Refusals for out-of-range, reversed and NaN restriction bounds
    const unit: readonly AutoMovieVector3Tuple[] = [
      [0, 0, 0],
      [1, 0, 0],
    ];
    for (const [a, b] of [
      [-0.1, 0.5],
      [0.5, 0.5],
      [0.6, 0.4],
      [0.2, 1.1],
      [Number.NaN, 0.5],
      [0.2, Number.NaN],
    ] as const) {
      assert.throws(() =>
        AutoMovieGeometryBernsteinSubdivision64.restrict(unit, a, b),
      );
      assert.throws(() =>
        AutoMovieGeometryBernsteinSubdivision64.restrictS([0, 1], a, b),
      );
    }
  });
});
