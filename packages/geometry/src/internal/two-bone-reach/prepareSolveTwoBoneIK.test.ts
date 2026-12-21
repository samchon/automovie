import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareSolveTwoBoneIK } from "./prepareSolveTwoBoneIK";

const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-12;

describe("prepareSolveTwoBoneIK", (): void => {
  test("bends and lifts by the law of cosines", (): void => {
    // Unit segments reaching sqrt(2): a right angle at the elbow, 45 degrees at the shoulder.
    const solve = prepareSolveTwoBoneIK(1, 1);
    const right = solve(Math.SQRT2);
    assert.ok(close(right.bend, 90));
    assert.ok(close(right.lift, 45));
    assert.equal(right.clamped, false);
    // A 3-4-5 triangle: the elbow opposite the hypotenuse is a right angle.
    const triangle = prepareSolveTwoBoneIK(3, 4)(5);
    assert.ok(close(triangle.bend, 90));
    assert.ok(close(triangle.lift, (Math.acos(3 / 5) * 180) / Math.PI));
  });

  test("straightens at full reach and clamps a reach beyond it", (): void => {
    const solve = prepareSolveTwoBoneIK(1, 1);
    const full = solve(2);
    assert.equal(full.bend, 180);
    assert.equal(full.lift, 0);
    assert.equal(full.clamped, false);
    const far = solve(3);
    assert.equal(far.bend, 180);
    assert.equal(far.clamped, true);
  });

  test("clamps a reach shorter than the segments' difference", (): void => {
    const near = prepareSolveTwoBoneIK(2, 1)(0.5);
    assert.equal(near.clamped, true);
    assert.equal(near.bend, 0);
  });

  test("refuses a nonpositive segment when prepared and a negative distance when solved", (): void => {
    assert.throws((): unknown => prepareSolveTwoBoneIK(0, 1), /upper length must be > 0/);
    assert.throws((): unknown => prepareSolveTwoBoneIK(1, 1)(-1), /non-negative/);
  });
});

describe("prepareSolveTwoBoneIK", () => {
  test("finds triangle angles and clamps to the folded or extended shell", () => {
    const solve = prepareSolveTwoBoneIK(3, 4);
    const right = solve(5);
    assert.ok(Math.abs(right.bend - 90) <= 1e-9);
    assert.ok(
      Math.abs(right.lift - (Math.atan2(4, 3) * 180) / Math.PI) <= 1e-9,
    );
    assert.equal(right.clamped, false);
    assert.equal(right.reachError, 0);
    assert.deepEqual(solve(7), { bend: 180, lift: 0, clamped: false, reachError: 0 });
    assert.deepEqual(solve(8), { bend: 180, lift: 0, clamped: true, reachError: 1 });
    assert.deepEqual(solve(1), { bend: 0, lift: 180, clamped: false, reachError: 0 });
    assert.deepEqual(solve(0), { bend: 0, lift: 180, clamped: true, reachError: 1 });
    assert.throws(() => solve(-1), /distance/i);
    assert.throws(
      () => prepareSolveTwoBoneIK(0, 4),
      /upper length/,
    );
  });
});
