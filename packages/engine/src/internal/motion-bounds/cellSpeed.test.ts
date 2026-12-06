import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { cellSpeed } from "./cellSpeed";
import type { IHermiteCell } from "./IHermiteCell";
import { vector } from "./vector";

function cell(b: number, c: number, d: number, duration: number): IHermiteCell {
  return {
    start: 0,
    end: duration,
    epoch: toMotionKeyFraction(0),
    duration: toMotionKeyFraction(duration),
    coefficients: [vector({ x: 0, y: 0, z: 0 }), vector({ x: b, y: 0, z: 0 }), vector({ x: c, y: 0, z: 0 }), vector({ x: d, y: 0, z: 0 })],
  };
}

describe("cellSpeed", () => {
  test("reads a linear cell's speed as its slope over its duration", () => {
    assert.equal(cellSpeed(cell(3, 0, 0, 1)), 3);
    assert.equal(cellSpeed(cell(3, 0, 0, 2)), 1.5);
  });

  test("bounds by the largest velocity control, b + 2c + 3d at the end", () => {
    // Controls b = 1, b + c = 2, b + 2c + 3d = 1 + 2 + 3 = 6.
    assert.equal(cellSpeed(cell(1, 1, 1, 1)), 6);
    // Controls 4, 4 - 2 = 2, 4 - 4 + 0 = 0: the start bounds.
    assert.equal(cellSpeed(cell(4, -2, 0, 1)), 4);
  });
});
