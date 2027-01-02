import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { encloseCubicLevel } from "../encloseCubicLevel";
import { toMotionKeyFraction } from "../motionKeyFraction";
import { projectCubicRoot } from "../projectCubicRoot";
import type { IGridRoots } from "./IGridRoots";
import { encloseUnitPolynomialRoots } from "./encloseUnitPolynomialRoots";

const zero = { numerator: 0n, denominator: 1n };
const one = { numerator: 1n, denominator: 1n };

describe("encloseUnitPolynomialRoots", () => {
  test("an overflowing squared duration cannot hide either direction of a finite crossing", () => {
    const seconds = powerOfTwo(600);
    const start = powerOfTwo(599);
    const end = start + powerOfTwo(547);
    // For -t + 2^-1000 t² the derivative is negative throughout.
    // At start the excess over -start is 2^198. At its successor the
    // quadratic term is below 2^200 while the linear drop is 2^547.
    for (const sign of [1, -1]) {
      const curve = Float64Array.of(0, -sign, sign * powerOfTwo(-1000), 0);
      assert.deepEqual(encloseCubicLevel(curve, seconds, -sign * start), {
        type: "polynomial", atStart: sign, afterStart: sign, atEnd: -sign,
        interior: [{ start, end, count: 1, after: -sign }],
      });
      assert.deepEqual(encloseCubicLevel(curve, seconds, -sign * seconds), {
        type: "polynomial", atStart: sign, afterStart: sign, atEnd: sign, interior: [],
      });
    }
  });

  test("two crossings in one absolute bracket keep the negative local component", () => {
    const epoch: number = 9_007_199_254_740_992;
    const q: Float64Array = Float64Array.of(1, -2, 1, 0);
    const roots: IGridRoots = encloseCubicLevel(q, 2, 0.25);
    assert.deepEqual(roots.interior.map(({ after, count }) => [after, count]), [[-1, 1], [1, 1]]);
    for (const [index, root] of roots.interior.entries()) {
      assert.ok(nclose(root.start, index + 0.5, 0) && nclose(root.end, index + 0.5, 0));
      const projected = projectCubicRoot(root, epoch);
      assert.ok(nclose(projected.start, epoch, 0) && nclose(projected.end, epoch + 2, 0));
    }
    // On the unit parameter the roots are 1/4 and 3/4, so the scale factor is four.
    const absolute: IGridRoots = encloseUnitPolynomialRoots(
      [0.75, -4, 4].map(toMotionKeyFraction), epoch, epoch + 2,
      toMotionKeyFraction(epoch), toMotionKeyFraction(2),
    );
    assert.equal(absolute.interior.length, 1);
    assert.equal(absolute.interior[0]!.count, 2);
    const stationary: IGridRoots = encloseCubicLevel(q, 2, 0, 0, 1);
    assert.equal(stationary.interior.length, 1);
    assert.ok(nclose(stationary.interior[0]!.start, 1, 0));
    assert.deepEqual([stationary.afterStart, stationary.atEnd], [-1, 1]);
  });

  test("two crossings in one absolute bracket keep their count when even local seconds cannot separate them", () => {
    // Both roots of (3t - 1)^2 = 2^-1074 occupy the gap containing 1/3.
    const roots = encloseCubicLevel(Float64Array.of(1, -6, 9, 0), 2, Number.MIN_VALUE);
    assert.equal(roots.interior.length, 1);
    const gap = roots.interior[0]!;
    assert.equal(gap.count, 2);
    assert.equal(gap.start, 1 / 3);
    assert.equal(gap.end, 1 / 3 + Number.EPSILON / 4);
    assert.deepEqual([roots.afterStart, gap.after], [1, 1]);
  });

  test("two crossings in one absolute bracket separate from equality and a nearby miss", () => {
    // (1 - t)^2 is exactly zero once. Offsetting by one subnormal leaves
    // distinct roots on opposite sides of one, even though 1 - level rounds to 1.
    const q: Float64Array = Float64Array.of(1, -2, 1, 0);
    const near: IGridRoots = encloseCubicLevel(q, 2, Number.MIN_VALUE);
    assert.deepEqual(near.interior.map(({ after }) => after), [-1, 1]);
    assert.ok(near.interior[0]!.start < 1 && near.interior[1]!.end > 1);
    assert.equal(encloseCubicLevel(q, 2, -Number.MIN_VALUE).interior.length, 0);
    for (const zero of [0, -0]) {
      assert.deepEqual(encloseCubicLevel(q, 2, zero).interior.map(({ after }) => after), [1]);
      const equal: IGridRoots = encloseCubicLevel(Float64Array.of(zero, 0, 0, 0), 2, 0);
      assert.deepEqual([equal.atStart, equal.afterStart, equal.atEnd, equal.interior.length], [0, 0, 0, 0]);
      const point: IGridRoots = encloseCubicLevel(q, 0, 1);
      assert.deepEqual([point.atStart, point.atEnd, point.interior.length], [0, 0, 0]);
    }
  });

  test("two crossings in one absolute bracket preserve all three signs of a non-unit cubic", () => {
    // (t - 1)(t - 2)(t - 3) in a packed curve after a different piece.
    const coefficients = Float64Array.of(4, 0, 0, 0, -6, 11, -6, 1);
    const roots = encloseCubicLevel(coefficients, 5, 0, 4);
    assert.equal(roots.type, "polynomial");
    assert.deepEqual([roots.atStart, roots.afterStart, roots.atEnd], [-1, -1, 1]);
    assert.deepEqual(roots.interior.map(({ start, end, count, after }) => [start, end, count, after]), [
      [1, 1, 1, 1], [2, 2, 1, -1], [3, 3, 1, 1],
    ]);
    const clipped = encloseCubicLevel(coefficients, 2, 0, 4);
    assert.equal(clipped.atEnd, 0);
    assert.deepEqual(clipped.interior, [roots.interior[0]]);
    const epoch: number = 18_014_398_509_481_984;
    for (const root of roots.interior) {
      const mapped = projectCubicRoot(root, epoch);
      assert.deepEqual([mapped.start, mapped.end, mapped.after], [epoch, epoch + 4, root.after]);
    }
  });

  test("maps times through the epoch and duration at an affine subnormal crossing", () => {
    const step: number = Number.MIN_VALUE;
    for (const slope of [1, 2]) {
      const roots = encloseCubicLevel(Float64Array.of(0, slope, 0, 0), 3 * step, step);
      assert.equal(roots.type, "affine");
      assert.deepEqual([roots.atStart, roots.afterStart, roots.atEnd], [-1, -1, 1]);
      assert.equal(roots.interior.length, 1);
      const root = roots.interior[0]!;
      assert.deepEqual([root.start, root.end, root.after], [slope === 1 ? step : 0, step, 1]);
      const mapped = projectCubicRoot(root, 1);
      assert.deepEqual([mapped.start, mapped.end], [1, 1 + Number.EPSILON]);
    }
  });

  test("maps times through the epoch and duration without counting affine endpoint roots twice", () => {
    for (const slope of [-1, 1]) {
      for (const root of [0, 3]) {
        const line = Float64Array.of(-slope * root, slope, 0, 0);
        const roots = encloseCubicLevel(line, 3, 0);
        assert.equal(roots.type, "affine");
        assert.deepEqual(roots.interior, []);
        assert.equal(roots.atStart, root === 0 ? 0 : -slope);
        assert.equal(roots.afterStart, root === 0 ? slope : -slope);
        assert.equal(roots.atEnd, root === 0 ? slope : 0);
      }
      // A triple root at one also has an affine square-free part. Its
      // zero derivative at the crossing leaves the change of sign intact.
      const triple = encloseCubicLevel(Float64Array.of(-slope, 3 * slope, -3 * slope, slope), 3, 0);
      assert.deepEqual(triple.interior, [{ start: 1, end: 1, count: 1, after: slope }]);
    }
  });

  test("keeps a tangent root between endpoint roots", () => {
    // x(x - 1)(3x - 1)^2 is negative on both sides of 1/3.
    const roots: IGridRoots = encloseUnitPolynomialRoots(
      [0, -1, 7, -15, 9].map(toMotionKeyFraction),
      0,
      1,
      zero,
      one,
    );
    assert.equal(roots.interior.length, 1);
    const [root] = roots.interior;
    assert.ok(nclose(root!.start, 1 / 3, 0));
    assert.ok(nclose(root!.end, 1 / 3 + Number.EPSILON / 4, 0));
    assert.equal(root!.after, -1);
    assert.equal(roots.afterStart, -1);
    assert.equal(roots.atEnd, 0);
  });

  test("separates roots on opposite sides of the same binary64 midpoint", () => {
    // (x - 1/2)^2 - 2^-110 has roots at 1/2 plus and minus 2^-55.
    const roots: IGridRoots = encloseUnitPolynomialRoots(
      [
        { numerator: (1n << 108n) - 1n, denominator: 1n << 110n },
        toMotionKeyFraction(-1),
        one,
      ],
      0,
      1,
      zero,
      one,
    );
    assert.equal(roots.interior.length, 2);
    const [left, right] = roots.interior;
    assert.ok(nclose(left!.start, 0.5 - Number.EPSILON / 4, 0));
    assert.ok(nclose(left!.end, 0.5, 0));
    assert.ok(nclose(right!.start, 0.5, 0));
    assert.ok(nclose(right!.end, 0.5 + Number.EPSILON / 2, 0));
    assert.equal(left!.after, -1);
    assert.equal(right!.after, 1);
  });

  test("encloses a simple root between adjacent times", () => {
    // x - 1/2: negative at 0, positive at 1 and after its root.
    const roots: IGridRoots = encloseUnitPolynomialRoots(
      [-0.5, 1].map(toMotionKeyFraction),
      0,
      1,
      zero,
      one,
    );
    assert.deepEqual(
      [roots.atStart, roots.afterStart, roots.atEnd],
      [-1, -1, 1],
    );
    assert.equal(roots.interior.length, 1);
    const [root] = roots.interior;
    assert.ok(root!.start <= 0.5 && 0.5 <= root!.end);
    assert.equal(root!.count, 1);
    assert.equal(root!.after, 1);
  });

  test("keeps a tangent root visible with its unchanged sign", () => {
    // (x - 1/2)^2 touches zero at 1/2 and stays positive.
    const roots: IGridRoots = encloseUnitPolynomialRoots(
      [0.25, -1, 1].map(toMotionKeyFraction),
      0,
      1,
      zero,
      one,
    );
    assert.equal(roots.interior.length, 1);
    assert.ok(roots.interior[0]!.start <= 0.5 && 0.5 <= roots.interior[0]!.end);
    assert.equal(roots.interior[0]!.after, 1);
  });

  test("reads end roots as signs, not interior enclosures", () => {
    // x(x - 1) is zero at both ends and negative just after 0.
    const roots: IGridRoots = encloseUnitPolynomialRoots(
      [0, -1, 1].map(toMotionKeyFraction),
      0,
      1,
      zero,
      one,
    );
    assert.deepEqual(
      [roots.atStart, roots.afterStart, roots.atEnd, roots.interior.length],
      [0, -1, 0, 0],
    );
  });

  test("maps times through the epoch and duration", () => {
    // Root at u = 1/2 of times [10, 14]: time 12.
    const roots: IGridRoots = encloseUnitPolynomialRoots(
      [-0.5, 1].map(toMotionKeyFraction),
      10,
      14,
      { numerator: 10n, denominator: 1n },
      { numerator: 4n, denominator: 1n },
    );
    assert.equal(roots.interior.length, 1);
    assert.ok(roots.interior[0]!.start <= 12 && 12 <= roots.interior[0]!.end);
  });

  test("maps times through the epoch and duration before rounding physical rate coefficients", () => {
    // Three times the increment is exactly halfway between adjacent coefficients
    // near three. Rounding first would turn the entire difference into zero.
    const value = Float64Array.of(0, 0, 0, 1 + Number.EPSILON);
    for (const order of [1, 2] as const) {
      const bound: Float64Array = order === 1
        ? Float64Array.of(0, 0, 3 + 4 * Number.EPSILON, 0)
        : Float64Array.of(0, 6 + 8 * Number.EPSILON, 0, 0);
      const roots = encloseCubicLevel(value, 3, 0, 0, 0, bound, order);
      assert.equal(roots.type, order === 1 ? "polynomial" : "affine");
      assert.deepEqual([roots.atStart, roots.afterStart, roots.atEnd], [0, -1, -1]);
      const slope = encloseCubicLevel(value, 3, 0, 0, 1, bound, order);
      assert.equal(slope.type, order === 1 ? "affine" : "constant");
      assert.equal(slope.afterStart, -1);
    }
  });

  test("maps times through the epoch and duration across zero and the negative binade boundary", () => {
    const local = encloseCubicLevel(Float64Array.of(1, -2, 1, 0), 2, 0.25);
    const epoch: number = -9_007_199_254_740_992;
    for (const [index, root] of local.interior.entries()) {
      const at = projectCubicRoot(root, epoch);
      assert.ok(nclose(at.start, epoch + index, 0));
      assert.ok(nclose(at.end, epoch + index + 1, 0));
      const near = projectCubicRoot(root, -0.5);
      assert.ok(nclose(near.start, index, 0) && nclose(near.end, index, 0));
      assert.equal(near.after, index === 0 ? -1 : 1);
    }
  });

  test("maps times through the epoch and duration with a constant speed limit on either side", () => {
    // The speed of t^2 on [0, 2] reaches four at the upper endpoint.
    const value = Float64Array.of(0, 0, 1, 0);
    for (const limit of [-5, 4, 5]) {
      const roots = encloseCubicLevel(value, 2, 0, 0, 0, Float64Array.of(limit, 0, 0, 0), 1);
      assert.equal(roots.type, "affine");
      assert.equal(roots.interior.length, 0);
      assert.equal(roots.afterStart, limit < 0 ? 1 : -1);
      assert.equal(roots.atEnd, Math.sign(4 - limit));
    }
  });

  test("maps times through the epoch and duration for falling, rising and tangent thirds", () => {
    for (const sign of [-1, 1]) {
      // Roots of 1 - 3u and its square at absolute time 10 + 5/3.
      for (const tangent of [false, true]) {
        const coefficients = tangent ? [1, -6, 9] : [1, -3];
        const roots = encloseUnitPolynomialRoots(
          coefficients.map((value) => toMotionKeyFraction(value * sign)), 10, 15,
          toMotionKeyFraction(10), toMotionKeyFraction(5),
        );
        assert.equal(roots.interior.length, 1);
        const crossing = roots.interior[0]!;
        assert.equal(crossing.count, 1);
        assert.equal(crossing.after, tangent ? sign : -sign);
        const a = toMotionKeyFraction(crossing.start);
        const b = toMotionKeyFraction(crossing.end);
        assert.ok(3n * a.numerator < 35n * a.denominator);
        assert.ok(3n * b.numerator > 35n * b.denominator);
        assert.equal(crossing.end - crossing.start, 8 * Number.EPSILON);
      }
    }
  });

  test("maps times through the epoch and duration with exact bound subtraction", () => {
    // The line t is common to the two curves. Cancelling it leaves
    // (t - 1)^2 minus the smallest positive binary64 number.
    const value = Float64Array.of(1, -1, 1, 0);
    const bound = Float64Array.of(Number.MIN_VALUE, 1, 0, 0);
    const roots = encloseCubicLevel(value, 3, 0, 0, 0, bound);
    assert.deepEqual(roots.interior.map(({ count, after }) => [count, after]), [[1, -1], [1, 1]]);
    assert.equal(roots.interior[0]!.end, 1);
    assert.equal(roots.interior[1]!.start, 1);
    const turns = encloseCubicLevel(value, 3, 0, 0, 1, bound);
    assert.equal(turns.interior.length, 1);
    assert.equal(turns.interior[0]!.start, 1);
    const point = encloseCubicLevel(value, 0, 1, 0, 0, bound);
    assert.deepEqual([point.atStart, point.atEnd], [-1, -1]);
  });
});
