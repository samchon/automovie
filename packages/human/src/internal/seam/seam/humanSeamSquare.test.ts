import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamSquare } from "./humanSeamSquare";

describe("humanSeamSquare", () => {
  test("removes the cross direction's component along the seam in the surface metric", () => {
    const metric: readonly [number, number, number] = [2, 0.5, 3];
    const along: readonly [number, number] = [1, 0.25];
    const square: [number, number] = humanSeamSquare(metric, [0.3, 1], along);
    const inner = (a: readonly number[], b: readonly number[]): number =>
      metric[0] * a[0]! * b[0]! + metric[1] * (a[0]! * b[1]! + a[1]! * b[0]!) + metric[2] * a[1]! * b[1]!;
    assert.ok(Math.abs(inner(square, along)) < 1e-15);
    // Only the along direction is added: square = cross + beta along.
    const beta: number = (square[0] - 0.3) / along[0];
    assert.ok(Math.abs(square[1] - (1 + beta * along[1])) < 1e-15);
  });

  test("leaves the cross direction when the along direction has no length", () => {
    assert.deepEqual(humanSeamSquare([1, 0, 1], [0.3, 1], [0, 0]), [0.3, 1]);
  });
});
