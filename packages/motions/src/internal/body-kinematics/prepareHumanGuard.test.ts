import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareHumanGuard } from "./prepareHumanGuard";

describe("prepareHumanGuard", async () => {
  const body = await humanFixtureBody("m-average");
  const stance = prepareStandStance(body);
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);

  test("turns both arm goals with the posture's heading", () => {
    const guard = prepareHumanGuard(body, "left");
    const ahead = guard(stance({ x: 0, y: 0, z: 0 }, 0, {}));
    const turned = guard(stance({ x: 0, y: 0, z: 0 }, 90, {}));
    for (const arm of ["leftArm", "rightArm"] as const)
      assert.ok(vclose(turned[arm].point, AutoMovieEngineQuaternion.rotateVector(turn, ahead[arm].point), 1e-9));
  });

  test("holds both gloves in front of the body", () => {
    const posture = stance({ x: 0, y: 0, z: 0 }, 0, {});
    const guard = prepareHumanGuard(body, "right")(posture);
    assert.ok(guard.leftArm.point.z > 0 && guard.rightArm.point.z > 0);
  });

  test("ignores the posture's own arm goals", () => {
    const posture = stance({ x: 0, y: 0, z: 0 }, 0, {});
    const guard = prepareHumanGuard(body, "left");
    const goal = { point: { x: 5, y: 5, z: 5 }, bend: { x: 5, y: 4, z: 5 } };
    assert.deepEqual(guard({ ...posture, limbs: { ...posture.limbs, leftArm: goal } }), guard(posture));
  });
});
