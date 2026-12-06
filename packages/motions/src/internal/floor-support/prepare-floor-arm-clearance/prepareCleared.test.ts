import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCleared } from "./prepareCleared";
import { prepareRooms } from "./prepareRooms";

describe("prepareCleared", () => {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.9, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { leftUpperArm: [30, 60, 0], rightUpperArm: [30, 60, 0], leftLowerArm: [20, 0, 0], rightLowerArm: [20, 0, 0] },
    limbs: {},
  };

  test("returns the posture itself while both arms keep within their rooms", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rooms = prepareRooms(body)(posture);
    assert.equal(prepareCleared(body)(posture, rooms), posture);
  });

  test("turns only the arm that exceeds its room back within it", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rooms = prepareRooms(body)(posture);
    const allowed = { left: rooms.left * 0.5, right: rooms.right };
    const cleared: IAutoMovieMotionHumanPosture = prepareCleared(body)(posture, allowed);
    assert.notDeepEqual(cleared.joints.leftUpperArm, posture.joints.leftUpperArm);
    assert.deepEqual(cleared.joints.rightUpperArm, posture.joints.rightUpperArm);
    assert.deepEqual(cleared.joints.rightLowerArm, posture.joints.rightLowerArm);
    assert.ok(prepareRooms(body)(cleared).left <= allowed.left + 1e-9);
  });
});
