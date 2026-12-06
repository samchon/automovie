import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanChainBetween } from "./humanChainBetween";

describe("humanChainBetween", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("walks a limb from its root to its tip, root first", () => {
    assert.deepEqual(humanChainBetween(body, "leftUpperArm", "leftHand"), [
      "leftUpperArm",
      "leftLowerArm",
      "leftHand",
    ]);
  });

  test("reads a bone as the one-link chain from itself", () => {
    assert.deepEqual(humanChainBetween(body, "rightHand", "rightHand"), [
      "rightHand",
    ]);
  });

  test("refuses a tip that does not descend from the root", () => {
    assert.equal(humanChainBetween(body, "leftUpperArm", "rightHand"), null);
    assert.equal(humanChainBetween(body, "leftHand", "leftUpperArm"), null);
  });
});
