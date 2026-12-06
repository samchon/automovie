import type { AutoMovieHumanoidBone, IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { orderHumanLimbs } from "./orderHumanLimbs";
import { prepareOrderHumanLimbs } from "./prepareOrderHumanLimbs";

function goal(on: AutoMovieHumanoidBone): IAutoMovieHumanLimbGoal {
  return { point: { x: 0, y: 1, z: 0 }, bend: { x: 0, y: 0, z: 1 }, on };
}

describe("prepareOrderHumanLimbs", () => {
  const order = prepareOrderHumanLimbs();

  test("orders as the unprepared order does for goals on every limb's bones", () => {
    const bones: AutoMovieHumanoidBone[] = [
      "leftUpperLeg",
      "rightFoot",
      "leftLowerArm",
      "rightIndexProximal",
      "head",
    ];
    for (const on of bones)
      for (const limb of ["leftArm", "rightArm", "leftLeg", "rightLeg"] as const)
        assert.deepEqual(order({ [limb]: goal(on) }), orderHumanLimbs({ [limb]: goal(on) }));
  });
});
