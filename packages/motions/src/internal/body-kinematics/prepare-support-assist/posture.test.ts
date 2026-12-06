import type { IAutoMovieMotionMeetingRole } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { posture } from "./posture";

test("keeps the entry posture when the role has one", () => {
  const entry = { pitch: 5 };
  const role = { entry: { posture: entry }, posture: { pitch: 9 } } as unknown as IAutoMovieMotionMeetingRole;
  assert.equal(posture(role), entry);
});

test("otherwise levels the role's posture and clears its joints and limbs", () => {
  const role = { posture: { root: "r", pitch: 9, roll: -3, joints: { neck: [1, 2, 3] }, limbs: { leftArm: {} } } } as unknown as IAutoMovieMotionMeetingRole;
  assert.deepEqual(posture(role), { root: "r", pitch: 0, roll: 0, joints: {}, limbs: {} });
});
