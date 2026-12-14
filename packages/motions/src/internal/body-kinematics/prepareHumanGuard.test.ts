import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareHumanGuard } from "./prepareHumanGuard";
import { preparePosedHumanGuard } from "./preparePosedHumanGuard";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

describe("prepareHumanGuard", async () => {
  const body = await humanFixtureBody("m-average");
  const stance = prepareStandStance(body);
  const turn = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);

  test("turns both arm goals with the posture's heading", () => {
    const guard = prepareHumanGuard(body, "left");
    const ahead = guard(stance({ x: 0, y: 0, z: 0 }, 0, {}));
    const turned = guard(stance({ x: 0, y: 0, z: 0 }, 90, {}));
    for (const arm of ["leftArm", "rightArm"] as const)
      assert.ok(vclose(turned[arm].point, AutoMovieCoreQuaternion.rotateVector(turn, ahead[arm].point), 1e-9));
  });

  test("holds both gloves in front of the body", () => {
    const posture = stance({ x: 0, y: 0, z: 0 }, 0, {});
    const guard = prepareHumanGuard(body, "right")(posture);
    assert.ok(guard.leftArm.point.z > 0 && guard.rightArm.point.z > 0);
  });

  test("uses the inherited spine turn for both hand targets on a displayed key", () => {
    const posture = stance({ x: 0, y: 0, z: 0 }, 0, {});
    const resolve = prepareResolveHumanPosture(body);
    const stated = {
      ...posture,
      joints: { ...posture.joints, spine: [0, 0, 15] as const },
      limbs: {},
    };
    const { spine: _spine, ...other } = stated.joints;
    const inherited = resolve(
      { ...stated, joints: other },
      { base: resolve(stated).pose },
    ).pose;
    const expected = prepareHumanGuard(body, "left")(stated);
    const displayed = preparePosedHumanGuard(body, "left")(inherited);
    for (const arm of ["leftArm", "rightArm"] as const) {
      assert.ok(vclose(displayed[arm].point, expected[arm].point, 1e-9));
      assert.ok(vclose(displayed[arm].bend, expected[arm].bend, 1e-9));
    }
  });

  test("ignores the posture's own arm goals", () => {
    const posture = stance({ x: 0, y: 0, z: 0 }, 0, {});
    const guard = prepareHumanGuard(body, "left");
    const goal = { point: { x: 5, y: 5, z: 5 }, bend: { x: 5, y: 4, z: 5 } };
    assert.deepEqual(guard({ ...posture, limbs: { ...posture.limbs, leftArm: goal } }), guard(posture));
  });
});
