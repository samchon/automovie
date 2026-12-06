import type { IAutoMovieHumanJointTransition } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanJointTransitionHalf } from "./humanJointTransitionHalf";

const SECTORS: IAutoMovieHumanJointTransition.ISectors = {
  u: [1, 0, 0],
  v: [0, 0, 1],
  terms: [5, 2, 0, 0, 0],
  least: 4,
  most: 6.5,
};

describe("humanJointTransitionHalf", () => {
  test("reads the profile at the direction's phase in the (u, v) plane", () => {
    // Phase pi/2 along v: 5 + 2 cos = 5.
    assert.equal(humanJointTransitionHalf(SECTORS, [0, 7, 3]), 5);
    // Phase pi/3 regardless of length or the normal component.
    assert.ok(Math.abs(humanJointTransitionHalf(SECTORS, [1, -4, Math.sqrt(3)]) - 6) <= 1e-12);
  });

  test("clamps the profile to its least and most halves", () => {
    assert.equal(humanJointTransitionHalf(SECTORS, [2, 0, 0]), 6.5);
    assert.equal(humanJointTransitionHalf(SECTORS, [-2, 0, 0]), 4);
  });
});
