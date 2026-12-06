import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_LIMB_CAPSULE_MINIMUM_RADIUS } from "./HUMAN_LIMB_CAPSULE_MINIMUM_RADIUS";
import { humanLimbCapsuleGirth } from "./humanLimbCapsuleGirth";

describe("humanLimbCapsuleGirth", () => {
  test("scales a radius at or above the floor unchanged", () => {
    assert.equal(humanLimbCapsuleGirth(30, 0.001), 0.03);
    assert.equal(
      humanLimbCapsuleGirth(HUMAN_LIMB_CAPSULE_MINIMUM_RADIUS, 2),
      2 * HUMAN_LIMB_CAPSULE_MINIMUM_RADIUS,
    );
  });

  test("raises a thinner radius to the floor before scaling", () => {
    const floor: number = humanLimbCapsuleGirth(HUMAN_LIMB_CAPSULE_MINIMUM_RADIUS, 3);
    assert.equal(humanLimbCapsuleGirth(0, 3), floor);
    assert.equal(humanLimbCapsuleGirth(HUMAN_LIMB_CAPSULE_MINIMUM_RADIUS / 2, 3), floor);
  });
});
