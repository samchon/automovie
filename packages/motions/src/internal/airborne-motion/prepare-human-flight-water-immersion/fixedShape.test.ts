import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { fixedShape } from "./fixedShape";

function posture(): IAutoMovieMotionHumanPosture {
  return { root: { x: 0, y: 1.5, z: 0.3 }, yaw: 10, pitch: -70, roll: 0, joints: { spine: [5, 0, 0] }, limbs: {} };
}

test("copies a shape with no rotation unchanged", () => {
  const key: IAutoMovieMotionHumanPosture = posture();
  const fixed: IAutoMovieMotionHumanPosture = fixedShape(key);
  assert.deepEqual(fixed, posture());
  assert.notEqual(fixed, key);
  fixed.root.y = 0;
  assert.deepEqual(key, posture());
});
