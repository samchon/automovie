import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMatrix3 } from "./AutoMovieGeometryMatrix3";

describe("AutoMovieGeometryMatrix3", (): void => {
  test("satisfies row-major algebraic laws across scales, signs, and axes", (): void => {
    for (const s of [1e-3, 1, 1e3]) {
      const a: readonly number[] = [
        2 * s, -1 * s, 3 * s,
        0, 4 * s, -2 * s,
        1 * s, 5 * s, 1 * s,
      ];
      const b: readonly number[] = [
        -3 * s, 2 * s, 1 * s,
        1 * s, 0, -4 * s,
        2 * s, 3 * s, 5 * s,
      ];
      const v: readonly number[] = [1 * s, -2 * s, 3 * s];

      // (A * B) * v === A * (B * v)
      const ab: number[] = AutoMovieGeometryMatrix3.multiply(a, b);
      const lhs: [number, number, number] = AutoMovieGeometryMatrix3.apply(ab, v);
      const rhs: [number, number, number] = AutoMovieGeometryMatrix3.apply(
        a,
        AutoMovieGeometryMatrix3.apply(b, v),
      );
      const tol: number = 1e-10 * s * s * s;
      for (let i: number = 0; i < 3; ++i) assert.ok(Math.abs(lhs[i]! - rhs[i]!) <= tol);

      // (A * B)^T === B^T * A^T and (A^T)^T === A (fresh copy)
      const at: number[] = AutoMovieGeometryMatrix3.transpose(a);
      const bt: number[] = AutoMovieGeometryMatrix3.transpose(b);
      const abt: number[] = AutoMovieGeometryMatrix3.transpose(ab);
      const btat: number[] = AutoMovieGeometryMatrix3.multiply(bt, at);
      for (let i: number = 0; i < 9; ++i) assert.ok(Math.abs(abt[i]! - btat[i]!) <= 1e-10 * s * s);
      const att: number[] = AutoMovieGeometryMatrix3.transpose(at);
      assert.notEqual(att, a);
      assert.deepEqual(att, a);

      // det(A * B) === det(A) * det(B) and det(A^T) === det(A)
      const toRows = (m: readonly number[]): readonly (readonly number[])[] => [
        [m[0]!, m[1]!, m[2]!],
        [m[3]!, m[4]!, m[5]!],
        [m[6]!, m[7]!, m[8]!],
      ];
      const detA: number = AutoMovieGeometryMatrix3.determinantOfRows(toRows(a));
      const detB: number = AutoMovieGeometryMatrix3.determinantOfRows(toRows(b));
      const detAB: number = AutoMovieGeometryMatrix3.determinantOfRows(toRows(ab));
      const detAT: number = AutoMovieGeometryMatrix3.determinantOfRows(toRows(at));
      assert.ok(Math.abs(detAT - detA) <= 1e-10 * Math.abs(detA));
      assert.ok(Math.abs(detAB - detA * detB) <= 1e-10 * Math.abs(detA * detB));

      // skew(u) * v === u × v and skew(u)^T === -skew(u)
      const u: readonly number[] = [2 * s, -3 * s, 5 * s];
      const skewU: number[] = AutoMovieGeometryMatrix3.skew(u);
      const crossViaSkew: [number, number, number] = AutoMovieGeometryMatrix3.apply(skewU, v);
      const expectedCross: readonly number[] = [
        u[1]! * v[2]! - u[2]! * v[1]!,
        u[2]! * v[0]! - u[0]! * v[2]!,
        u[0]! * v[1]! - u[1]! * v[0]!,
      ];
      for (let i: number = 0; i < 3; ++i)
        assert.ok(Math.abs(crossViaSkew[i]! - expectedCross[i]!) <= 1e-10 * s * s);
      const skewUT: number[] = AutoMovieGeometryMatrix3.transpose(skewU);
      for (let i: number = 0; i < 9; ++i) assert.equal(skewUT[i]! + skewU[i]!, 0);
    }
  });

  test("retains representable mixed-scale determinants and cancellation signs", () => {
    for (const s of [1e-200, 1e200, 1e308]) {
      const det = AutoMovieGeometryMatrix3.determinantOfRows([
        [1 / s, 0, 0], [0, s, 0], [0, 0, -s],
      ]);
      assert.ok(Math.abs(det / s + 1) <= 2 * Number.EPSILON);
    }
    const d = 2 ** -27;
    assert.equal(AutoMovieGeometryMatrix3.determinantOfRows([
      [1, 0, 0], [0, 1 + d, 1], [0, 1, 1 - d],
    ]), -d * d);
  });

  test("refuses malformed lengths and overflowing binary64 products, while determinantOfRows propagates IEEE nonfinite", (): void => {
    assert.throws(() => AutoMovieGeometryMatrix3.skew([1, 2]));
    assert.throws(() => AutoMovieGeometryMatrix3.transpose([1, 2, 3]));
    assert.throws(() => AutoMovieGeometryMatrix3.multiply([1, 2], [1, 0, 0, 0, 1, 0, 0, 0, 1]));
    assert.throws(() => AutoMovieGeometryMatrix3.apply([1, 0, 0, 0, 1, 0, 0, 0, 1], [1, 2]));
    const huge: readonly number[] = [1e200, 0, 0, 0, 1, 0, 0, 0, 1];
    assert.throws(() => AutoMovieGeometryMatrix3.multiply(huge, huge));
    assert.throws(() => AutoMovieGeometryMatrix3.apply(huge, [1e200, 0, 0]));
    assert.ok(
      Number.isNaN(
        AutoMovieGeometryMatrix3.determinantOfRows([
          [Number.NaN, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ]),
      ),
    );
  });
});

test("noncommuting shears preserve row order and refuse intermediate overflow", () => {
  const a = [1, 2, 0, 0, 1, 0, 0, 0, 1];
  const b = [1, 0, 0, 3, 1, 0, 0, 0, 1];
  assert.deepEqual(AutoMovieGeometryMatrix3.multiply(a, b), [7, 2, 0, 3, 1, 0, 0, 0, 1]);
  assert.deepEqual(AutoMovieGeometryMatrix3.multiply(b, a), [1, 2, 0, 3, 7, 0, 0, 0, 1]);
  const m = Number.MAX_VALUE;
  const huge = [m, m, -m, 0, 1, 0, 0, 0, 1];
  assert.throws(() => AutoMovieGeometryMatrix3.apply(huge, [1, 1, 1]), /not representable/);
  assert.throws(() => AutoMovieGeometryMatrix3.multiply(huge, b), /not representable/);
});
