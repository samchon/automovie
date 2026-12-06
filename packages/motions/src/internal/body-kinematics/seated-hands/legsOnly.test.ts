import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { legsOnly } from "./legsOnly";

test("keeps the present leg goals in order and drops the arms", () => {
  const leg = { point: { x: 0, y: 0, z: 0 }, bend: { x: 0, y: 0, z: 1 } };
  const arm = { ...leg, point: { x: 1, y: 1, z: 1 } };
  const posture = { limbs: { leftArm: arm, rightLeg: leg } } as unknown as IAutoMovieMotionHumanPosture;
  const limbs = legsOnly(posture);
  assert.deepEqual(Object.keys(limbs), ["rightLeg"]);
  assert.equal(limbs.rightLeg, leg);
});
