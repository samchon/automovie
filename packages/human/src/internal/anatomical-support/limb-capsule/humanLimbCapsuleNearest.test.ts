import type { IAutoMovieHumanBindingLimb } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLimbCapsuleNearest } from "./humanLimbCapsuleNearest";

describe("humanLimbCapsuleNearest", () => {
  test("returns the smallest signed height over the limbs", () => {
    const upper = { from: [0, 0, 0], to: [0, 100, 0], near: 5, far: 5 } as IAutoMovieHumanBindingLimb;
    const lower = { from: [0, 0, 0], to: [100, 0, 0], near: 5, far: 5 } as IAutoMovieHumanBindingLimb;
    // 20 from the first axis, 50 from the second.
    assert.equal(humanLimbCapsuleNearest([20, 50, 0], [upper, lower]), 15);
    // Inside the second capsule: negative.
    assert.equal(humanLimbCapsuleNearest([60, 2, 0], [upper, lower]), -3);
  });

  test("is infinitely far from no limbs", () => {
    assert.equal(humanLimbCapsuleNearest([0, 0, 0], []), Infinity);
  });
});
