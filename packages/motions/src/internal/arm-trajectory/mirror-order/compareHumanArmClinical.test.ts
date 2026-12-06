import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { compareHumanArmClinical } from "./compareHumanArmClinical";

describe("compareHumanArmClinical", () => {
  const arm = (
    upper: readonly [number, number, number],
    lower: readonly [number, number, number],
    hand: readonly [number, number, number],
  ): IAutoMovieMotionHumanArmClearance.IArm => ({ upper, lower, hand });

  test("orders by the upper arm, then the lower, then the hand", () => {
    // The upper arm decides over greater lower and hand angles.
    assert.equal(compareHumanArmClinical(arm([0, 0, 0], [90, 0, 0], [90, 0, 0]), arm([1, 0, 0], [0, 0, 0], [0, 0, 0])), -1);
    assert.equal(compareHumanArmClinical(arm([1, 0, 0], [0, 0, 90], [90, 0, 0]), arm([1, 0, 0], [0, 1, 0], [0, 0, 0])), -1);
    assert.equal(compareHumanArmClinical(arm([1, 0, 0], [0, 1, 0], [0, 0, -1]), arm([1, 0, 0], [0, 1, 0], [0, 0, 0])), -1);
    assert.equal(compareHumanArmClinical(arm([1, 2, 3], [4, 5, 6], [7, 8, 9]), arm([1, 2, 3], [4, 5, 6], [7, 8, 9])), 0);
  });

  test("tells a negative zero angle before a positive one, and reverses when exchanged", () => {
    const a = arm([10, -0, 0], [0, 0, 0], [0, 0, 0]);
    const b = arm([10, 0, 0], [0, 0, 0], [0, 0, 0]);
    assert.deepStrictEqual([compareHumanArmClinical(a, b), compareHumanArmClinical(b, a)], [-1, 1]);
  });
});
