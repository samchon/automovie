import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { orderHumanLimbs } from "./orderHumanLimbs";

function goal(on?: IAutoMovieHumanLimbGoal["on"]): IAutoMovieHumanLimbGoal {
  return {
    point: { x: 0, y: 1, z: 0.3 },
    bend: { x: 0, y: 1, z: -0.2 },
    ...(on === undefined ? {} : { on }),
  };
}

// Legacy test_motions_posture_order_limbs 1-5.
describe("orderHumanLimbs", () => {
  test("fits free goals legs first, then arms, left before right", () => {
    assert.deepEqual(orderHumanLimbs({ leftArm: goal(), rightLeg: goal() }), [
      "leftLeg",
      "rightLeg",
      "leftArm",
      "rightArm",
    ]);
  });

  test("fits a limb after the limb whose bone its goal rides", () => {
    assert.deepEqual(
      orderHumanLimbs({ leftArm: goal("rightLowerArm"), rightArm: goal() }),
      ["leftLeg", "rightLeg", "rightArm", "leftArm"],
    );
    // A finger belongs to its arm.
    assert.deepEqual(orderHumanLimbs({ rightLeg: goal("leftIndexProximal") }), [
      "leftLeg",
      "leftArm",
      "rightLeg",
      "rightArm",
    ]);
  });

  test("orders nothing for a goal on a shared bone or on the limb's own", () => {
    assert.deepEqual(
      orderHumanLimbs({ leftArm: goal("chest"), rightArm: goal("rightHand") }),
      ["leftLeg", "rightLeg", "leftArm", "rightArm"],
    );
  });

  test("refuses two limbs attached to each other, naming both", () => {
    assert.throws(
      () =>
        orderHumanLimbs({
          leftArm: goal("rightLowerArm"),
          rightArm: goal("leftLowerArm"),
        }),
      /leftArm.*rightArm.*attached to each other|rightArm.*leftArm.*attached to each other/,
    );
  });
});
