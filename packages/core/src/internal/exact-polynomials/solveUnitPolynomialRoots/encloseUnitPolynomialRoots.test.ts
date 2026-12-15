import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { toMotionKeyFraction } from "../motionKeyFraction";
import type { IGridRoots } from "./IGridRoots";
import { encloseUnitPolynomialRoots } from "./encloseUnitPolynomialRoots";

const zero = { numerator: 0n, denominator: 1n };
const one = { numerator: 1n, denominator: 1n };

describe("encloseUnitPolynomialRoots", () => {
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
});
