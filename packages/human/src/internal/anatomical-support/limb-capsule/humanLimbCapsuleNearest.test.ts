import type { AutoMovieVector3Tuple, IAutoMovieHumanBindingLimb } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbCapsuleNearest } from "./humanLimbCapsuleNearest";

// A 5 mm capsule from the origin to `to`.
function capsule(to: AutoMovieVector3Tuple): IAutoMovieHumanBindingLimb {
  return {
    bone: "fixture",
    slot: 0,
    parent: null,
    from: [0, 0, 0],
    to,
    near: 5,
    far: 5,
    turn: 0,
    planes: [],
    lips: null,
    midline: 0,
    clear: null,
    side: 1,
    rivals: [],
    own: [],
    contest: 0,
    kids: [],
  };
}

describe("humanLimbCapsuleNearest", () => {
  test("returns the smallest signed height over the limbs", () => {
    const upper: IAutoMovieHumanBindingLimb = capsule([0, 100, 0]);
    const lower: IAutoMovieHumanBindingLimb = capsule([100, 0, 0]);
    // 20 from the first axis, 50 from the second.
    assert.equal(humanLimbCapsuleNearest([20, 50, 0], [upper, lower]), 15);
    // Inside the second capsule: negative.
    assert.equal(humanLimbCapsuleNearest([60, 2, 0], [upper, lower]), -3);
  });

  test("is infinitely far from no limbs", () => {
    assert.equal(humanLimbCapsuleNearest([0, 0, 0], []), Infinity);
  });
});
