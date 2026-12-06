import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmObservationLimbs } from "./prepareHumanArmObservationLimbs";

const goal: IAutoMovieHumanLimbGoal = {
  point: { x: 0, y: 1, z: 0.3 },
  bend: { x: 0, y: 0, z: -1 },
};
const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
  leftArm: goal,
  rightArm: goal,
  rightLeg: goal,
};

describe("prepareHumanArmObservationLimbs", () => {
  test("removes the left arm's goal and keeps every other limb's", () => {
    assert.deepEqual(
      Object.keys(prepareHumanArmObservationLimbs("left")(limbs)).sort(),
      ["rightArm", "rightLeg"],
    );
  });

  test("removes the right arm's goal and keeps every other limb's", () => {
    assert.deepEqual(
      Object.keys(prepareHumanArmObservationLimbs("right")(limbs)).sort(),
      ["leftArm", "rightLeg"],
    );
  });

  test("reads goals without the arm unchanged", () => {
    assert.deepEqual(prepareHumanArmObservationLimbs("left")({ rightLeg: goal }), {
      rightLeg: goal,
    });
    assert.deepEqual(Object.keys(limbs).length, 3);
  });
});
