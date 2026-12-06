import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { mirroredPose } from "./mirroredPose";

const POSE: IAutoMoviePose = {
  skeleton: "human",
  root: { translation: { x: 0.25, y: 1, z: 0 }, rotation: { x: 0, y: 0.6, z: 0, w: 0.8 }, scale: { x: 1, y: 1, z: 1 } },
  joints: [
    { bone: "leftUpperArm", flexion: 20, abduction: 40, twist: 5 },
    { bone: "spine", flexion: 10, abduction: 3, twist: -6 },
  ],
};

describe("mirroredPose", () => {
  test("reflects the root and every joint, keeping the joints' order", () => {
    assert.deepStrictEqual(mirroredPose(POSE), {
      skeleton: "human",
      root: { translation: { x: -0.25, y: 1, z: 0 }, rotation: { x: 0, y: -0.6, z: -0, w: 0.8 }, scale: { x: 1, y: 1, z: 1 } },
      joints: [
        { bone: "rightUpperArm", flexion: 20, abduction: 40, twist: 5 },
        { bone: "spine", flexion: 10, abduction: -3, twist: 6 },
      ],
    });
  });

  test("is its own inverse", () => {
    assert.deepStrictEqual(mirroredPose(mirroredPose(POSE)), POSE);
  });
});
