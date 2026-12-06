import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { at } from "./at";

const POSE: IAutoMovieMotionHumanLieDown.IPose = { pitch: -80, roll: 12, joints: { neck: [-20, 0, 0] } };

test("roots the pose at the origin under its heading, rolling to the left", () => {
  const posture = at(POSE, 45, false);
  assert.deepEqual(posture.root, { x: 0, y: 0, z: 0 });
  assert.equal(posture.yaw, 45);
  assert.equal(posture.pitch, -80);
  assert.equal(posture.roll, 12);
  assert.strictEqual(posture.joints, POSE.joints);
  assert.deepEqual(posture.limbs, {});
});

test("mirrors only the roll", () => {
  const posture = at(POSE, 45, true);
  assert.equal(posture.roll, -12);
  assert.equal(posture.pitch, -80);
});
