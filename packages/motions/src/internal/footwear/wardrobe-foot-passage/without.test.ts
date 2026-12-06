import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { without } from "./without";

/** Goals for both legs and an arm. */
const LIMBS: IAutoMovieMotionHumanPosture["limbs"] = {
  leftLeg: { point: { x: -0.1, y: 0, z: 0 }, bend: { x: 0, y: 0, z: 1 } },
  rightLeg: { point: { x: 0.1, y: 0, z: 0 }, bend: { x: 0, y: 0, z: 1 } },
  leftArm: { point: { x: -0.3, y: 1, z: 0.2 }, bend: { x: 0, y: 0, z: -1 } },
};

describe("without", () => {
  test("drops only the side's leg goal", () => {
    assert.deepEqual(Object.keys(without(LIMBS, "left")).sort(), [
      "leftArm",
      "rightLeg",
    ]);
    assert.deepEqual(Object.keys(without(LIMBS, "right")).sort(), [
      "leftArm",
      "leftLeg",
    ]);
  });

  test("leaves the given goals untouched", () => {
    without(LIMBS, "left");
    assert.ok("leftLeg" in LIMBS);
  });
});
