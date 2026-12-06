import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { MOTION_KEY_ZERO, toMotionKeyFraction, type IMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import { rotationParentImaginary } from "./rotationParentImaginary";

const q = (...values: number[]): IMotionKeyFraction[] => values.map(toMotionKeyFraction);

describe("rotationParentImaginary", () => {
  test("reads Im(right) from identity and zero between equal rotations", () => {
    assert.deepEqual(rotationParentImaginary(q(0, 0, 0, 1), q(0.25, 0.5, 0.75, 0.5)), q(0.25, 0.5, 0.75));
    assert.deepEqual(rotationParentImaginary(q(0.5, 0.5, 0.5, 0.5), q(0.5, 0.5, 0.5, 0.5)), [MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO]);
  });

  test("is antisymmetric in its arguments", () => {
    const left = q(0.5, -0.25, 0.125, 0.75);
    const right = q(-0.5, 0.25, 0.5, 0.25);
    const forward = rotationParentImaginary(left, right);
    const backward = rotationParentImaginary(right, left);
    assert.deepEqual(backward.map((v) => ({ numerator: -v.numerator, denominator: v.denominator })), forward);
  });
});
