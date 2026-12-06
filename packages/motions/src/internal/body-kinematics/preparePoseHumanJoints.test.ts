import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePoseHumanJoints } from "./preparePoseHumanJoints";

test("writes one rootless record per authored joint with its clinical triple", () => {
  const pose = preparePoseHumanJoints({ skeleton: { id: "rig" } } as unknown as IAutoMovieMotionHumanBody)({
    neck: [10, -2, 3],
    leftLowerArm: [45, 0, -0],
  });
  assert.deepEqual(pose, {
    skeleton: "rig",
    root: null,
    joints: [
      { bone: "neck", flexion: 10, abduction: -2, twist: 3 },
      { bone: "leftLowerArm", flexion: 45, abduction: 0, twist: -0 },
    ],
  });
  assert.ok(Object.is(pose.joints[1]!.twist, -0));
});
