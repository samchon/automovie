import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import {
  compareMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../motionKeyFraction";
import type { IUnitPolynomialRootInterval } from "./IUnitPolynomialRootInterval";
import { solveUnitPolynomialRoots } from "./solveUnitPolynomialRoots";

const contains = (
  interval: IUnitPolynomialRootInterval,
  x: IMotionKeyFraction,
): boolean =>
  compareMotionKeyFractions(interval.low, x) <= 0 &&
  compareMotionKeyFractions(x, interval.high) <= 0;

describe("solveUnitPolynomialRoots", () => {
  test("isolates each distinct root of a quadratic", () => {
    // (x - 1/4)(x - 3/4) = x^2 - x + 3/16.
    const intervals = solveUnitPolynomialRoots(
      [3 / 16, -1, 1].map(toMotionKeyFraction),
      (roots: readonly IUnitPolynomialRootInterval[]) =>
        roots.length === 2 ? roots : undefined,
    );
    assert.ok(intervals !== undefined);
    assert.ok(contains(intervals![0]!, { numerator: 1n, denominator: 4n }));
    assert.ok(contains(intervals![1]!, { numerator: 3n, denominator: 4n }));
  });

  test("hands an empty list when no root lies inside", () => {
    // x + 1 and a constant have no root in (0, 1).
    const empty = (roots: readonly IUnitPolynomialRootInterval[]): number =>
      roots.length;
    assert.equal(
      solveUnitPolynomialRoots([1, 1].map(toMotionKeyFraction), empty),
      0,
    );
    assert.equal(solveUnitPolynomialRoots([toMotionKeyFraction(3)], empty), 0);
  });

  test("returns undefined when the caller never accepts", () => {
    assert.equal(
      solveUnitPolynomialRoots(
        [-0.5, 1].map(toMotionKeyFraction),
        (): undefined => undefined,
      ),
      undefined,
    );
  });
});
