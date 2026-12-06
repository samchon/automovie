import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { toMotionKeyFraction } from "../motionKeyFraction";
import type { IGridRoots } from "./IGridRoots";
import { encloseUnitPolynomialRoots } from "./encloseUnitPolynomialRoots";

const zero = { numerator: 0n, denominator: 1n };
const one = { numerator: 1n, denominator: 1n };

describe("encloseUnitPolynomialRoots", () => {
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
