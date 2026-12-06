import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareOmitHumanLimbs } from "./prepareOmitHumanLimbs";

const goal: IAutoMovieHumanLimbGoal = {
  point: { x: 0, y: 1, z: 0 },
  bend: { x: 0, y: 0, z: 1 },
};

describe("prepareOmitHumanLimbs", () => {
  test("drops the omitted limbs and keeps the others' own goals", () => {
    const omit = prepareOmitHumanLimbs(["leftArm", "rightLeg"]);
    const kept = omit({ leftArm: goal, rightArm: goal, rightLeg: goal });
    assert.deepEqual(Object.keys(kept), ["rightArm"]);
    assert.equal(kept.rightArm, goal);
  });

  test("adds no entry for a kept limb without a goal", () => {
    assert.deepEqual(prepareOmitHumanLimbs([])({ leftLeg: goal }), { leftLeg: goal });
  });
});
