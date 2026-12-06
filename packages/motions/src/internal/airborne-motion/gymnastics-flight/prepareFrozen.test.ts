import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { frozenView } from "./frozenView";
import { prepareFrozen } from "./prepareFrozen";

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 1.6, z: 0 },
  yaw: 0,
  pitch: -30,
  roll: 0,
  joints: { spine: [30, 0, 0], leftUpperLeg: [60, 0, 0], rightUpperLeg: [60, 0, 0] },
  limbs: {},
};

test("freezes a posture at the joints the body resolves it to", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const frozen: IAutoMovieMotionHumanPosture = prepareFrozen(body)(POSTURE);
  assert.deepEqual(frozen, frozenView(POSTURE, prepareResolveHumanPosture(body)(POSTURE).pose));
  assert.deepEqual(frozen.limbs, {});
});
