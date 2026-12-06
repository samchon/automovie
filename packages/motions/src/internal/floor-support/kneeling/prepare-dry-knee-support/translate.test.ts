import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { translate } from "./translate";

describe("translate", () => {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0.25, y: 0.9, z: -1.5 },
    yaw: 30,
    pitch: 5,
    roll: -2,
    joints: {},
    limbs: {},
  };

  test("returns the posture itself for a zero offset", () => {
    assert.equal(translate(posture, 0), posture);
  });

  test("moves the root height alone and leaves the source posture as it was", () => {
    const moved: IAutoMovieMotionHumanPosture = translate(posture, -0.125);
    assert.notEqual(moved, posture);
    assert.deepEqual(moved, {
      ...posture,
      root: { x: 0.25, y: 0.775, z: -1.5 },
    });
    assert.equal(moved.joints, posture.joints);
    assert.equal(moved.limbs, posture.limbs);
    assert.deepEqual(posture.root, { x: 0.25, y: 0.9, z: -1.5 });
  });
});
