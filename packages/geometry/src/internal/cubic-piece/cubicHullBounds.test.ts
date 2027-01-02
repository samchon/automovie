import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryCubicPieceOperations } from "../../index";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";

describe("cubicHullBounds", (): void => {
  test("a finite scaled term remains enclosed when the duration power overflows", () => {
    const seconds = powerOfTwo(600);
    for (const sign of [1, -1]) {
      const curve = Float64Array.of(0, -sign, sign * powerOfTwo(-1000), 0);
      const hull = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(curve, 0, seconds);
      // The endpoint differs from -sign * seconds by only 2^200,
      // much less than half a binary64 step in either direction.
      assert.ok(hull.min <= Math.min(0, -sign * seconds));
      assert.ok(hull.max >= Math.max(0, -sign * seconds));
      assert.ok(hull.maxAbsRate >= 1);
    }
  });

  test("the rate hull covers both the real derivative and overflow in Horner evaluation", () => {
    const large = powerOfTwo(1023);
    for (const sign of [1, -1]) {
      const curve = Float64Array.of(0, 0, 0, sign * large);
      const hull = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(curve, 0, 0.25);
      assert.ok(hull.maxAbsRate >= 3 * powerOfTwo(1019));
      assert.ok(hull.maxAbsRate >= Math.abs(AutoMovieGeometryCubicPieceOperations.cubicRate(curve, 0, 0.25)));
    }
  });

  test("the rate hull retains its bound when derivative terms overflow in opposite directions", () => {
    const large = powerOfTwo(1023);
    for (const sign of [1, -1]) {
      // At one the exact derivative is -sign * large, even though
      // its two scaled terms overflow with opposite signs.
      const opposed = Float64Array.of(0, 0, sign * large, -sign * large);
      assert.ok(AutoMovieGeometryCubicPieceOperations.cubicHullBounds(opposed, 0, 1).maxAbsRate >= large);
    }
  });

  test("cubicHullBounds conservatively encloses exact cubicRange and velocity magnitude", (): void => {
    const c: Float64Array = Float64Array.of(1, -2, 3, -1);
    const seconds: number = 2;
    const hull = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(c, 0, seconds);
    const exact = AutoMovieGeometryCubicPieceOperations.cubicRange(c, 0, 0, seconds, 0);
    const exactRate = AutoMovieGeometryCubicPieceOperations.cubicRange(c, 0, 0, seconds, 1);
    assert.ok(hull.min <= exact.least);
    assert.ok(hull.max >= exact.greatest);
    assert.ok(
      hull.maxAbsRate >=
        Math.max(Math.abs(exactRate.least), Math.abs(exactRate.greatest)),
    );
    // Control values 1, -1/3, 7/3, 1 of the cubic and -2, 4, -2 of its rate over [0, 2].
    assert.ok(Math.abs(hull.min + 1 / 3) < 1e-14);
    assert.ok(Math.abs(hull.max - 7 / 3) < 1e-14);
    assert.ok(Math.abs(hull.maxAbsRate - 4) < 1e-14);
  });

  test("cubicHullBounds strictly encloses Horner rounding with zero slack and exactly four coefficient reads", (): void => {
    const halfUlp: number = 2 ** -53;
    const pos: Float64Array = Float64Array.of(1, halfUlp, halfUlp, 0);
    let reads: number = 0;
    const tracked: ArrayLike<number> = {
      length: 4,
      get 0(): number {
        ++reads;
        return pos[0]!;
      },
      get 1(): number {
        ++reads;
        return pos[1]!;
      },
      get 2(): number {
        ++reads;
        return pos[2]!;
      },
      get 3(): number {
        ++reads;
        return pos[3]!;
      },
    };
    const hullPos = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(tracked, 0, 1);
    assert.equal(reads, 4);
    const valPos: number = AutoMovieGeometryCubicPieceOperations.cubicValue(pos, 0, 1);
    assert.equal(valPos, 1 + 2 ** -52);
    assert.ok(hullPos.max >= valPos, `expected max >= ${valPos}, got ${hullPos.max}`);
    assert.ok(hullPos.min <= pos[0]!);
    assert.ok(hullPos.maxAbsRate >= Math.abs(AutoMovieGeometryCubicPieceOperations.cubicRate(pos, 0, 1)));

    const neg: Float64Array = Float64Array.of(-1, -halfUlp, -halfUlp, 0);
    const hullNeg = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(neg, 0, 1);
    const valNeg: number = AutoMovieGeometryCubicPieceOperations.cubicValue(neg, 0, 1);
    assert.equal(valNeg, -(1 + 2 ** -52));
    assert.ok(hullNeg.min <= valNeg, `expected min <= ${valNeg}, got ${hullNeg.min}`);
    assert.ok(hullNeg.max >= neg[0]!);
    assert.ok(hullNeg.maxAbsRate >= Math.abs(AutoMovieGeometryCubicPieceOperations.cubicRate(neg, 0, 1)));
  });
});
