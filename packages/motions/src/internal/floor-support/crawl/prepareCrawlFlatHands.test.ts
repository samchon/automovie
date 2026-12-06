import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { FLAT } from "./FLAT";
import { prepareCrawlFlatHands } from "./prepareCrawlFlatHands";

describe("prepareCrawlFlatHands", () => {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.5, z: 0 },
    yaw: 30,
    pitch: 70,
    roll: 0,
    joints: { spine: [12, 0, 0], leftUpperArm: [80, 5, 0] },
    limbs: {},
  };

  test("lays both hands flat and keeps every other joint and the body's placement", () => {
    const flat = prepareCrawlFlatHands()(posture);
    assert.deepEqual(flat.joints, { ...posture.joints, ...FLAT.left, ...FLAT.right });
    assert.equal(flat.joints.spine, posture.joints.spine);
    assert.equal(flat.root, posture.root);
    assert.equal(flat.yaw, 30);
    assert.equal(flat.pitch, 70);
  });

  test("leaves the input posture unchanged", () => {
    prepareCrawlFlatHands()(posture);
    assert.deepEqual(Object.keys(posture.joints), ["spine", "leftUpperArm"]);
  });
});
