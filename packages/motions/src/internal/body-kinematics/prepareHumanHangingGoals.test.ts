import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanHangingGoals } from "./prepareHumanHangingGoals";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

test("pins each hand where the posture leaves it, so resolving the pinned posture keeps both hands", async () => {
  const body = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = { root: { x: 0, y: body.measure.hipHeight, z: 0 }, yaw: 25, pitch: 0, roll: 0, joints: { leftLowerArm: [40, 0, 0] }, limbs: {} };
  const pinned = prepareHumanHangingGoals(body)(posture);
  assert.deepEqual(Object.keys(pinned.limbs).sort(), ["leftArm", "rightArm"]);
  const bones = preparePoseBones(body)(prepareResolveHumanPosture(body)(pinned).pose);
  for (const side of ["left", "right"] as const) {
    const hand = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldPosition;
    assert.ok(AutoMovieEngineVector3.distance(hand, pinned.limbs[`${side}Arm`]!.point) < 1e-3, side);
  }
});
