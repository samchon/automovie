import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IFreezeResult } from "./IFreezeResult";
import { prepareFrozen } from "./prepareFrozen";
import { prepareFreeze } from "./prepareFreeze";

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 1.6, z: 0 },
  yaw: 0,
  pitch: -30,
  roll: 0,
  joints: { spine: [30, 0, 0], leftUpperLeg: [60, 0, 0], rightUpperLeg: [60, 0, 0] },
  limbs: {},
};

test("freezes a posture and keeps the pose it was read from", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const frozen: IFreezeResult = prepareFreeze(body)(POSTURE);
  assert.deepEqual(frozen.posture, prepareFrozen(body)(POSTURE));
  assert.ok(frozen.pose.joints.length > 0);
});
