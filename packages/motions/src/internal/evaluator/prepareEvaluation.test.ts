import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { AutoMovieMotionHumanEvaluator } from "@automovie/motions";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { preparedMotion } from "../../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("keeps a sampled posture and its closed goals isolated from another second", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const motion = preparedMotion.of([
    {
      type: "joint",
      bone: "head",
      start: 0,
      end: 1,
      blend: "replace",
      angles: { times: [0, 1], width: 3, degree: 1, coefficients: [4, 8, 0, 0, 0, 0] },
    },
  ]);
  const beneath: IAutoMovieMotionHumanPosture = {
    root: { x: 2, y: 0, z: 3 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { head: [1, 0, 0], leftLowerArm: [34, 0, 0] },
    limbs: {},
  };
  const read = AutoMovieMotionHumanEvaluator.prepareSample(body, motion, true);
  const late = read(0.75, [], undefined, beneath);
  const early = read(0.25, [], undefined, beneath);
  assert.deepEqual(late.posture.joints, { head: [10, 0, 0], leftLowerArm: [34, 0, 0] });
  assert.deepEqual(early.posture.joints, { head: [6, 0, 0], leftLowerArm: [34, 0, 0] });
  assert.deepEqual(beneath.joints, { head: [1, 0, 0], leftLowerArm: [34, 0, 0] });
  assert.deepEqual(late.closed, []);
  assert.deepEqual(early.closed, []);
  assert.notEqual(late.closed, early.closed);
  assert.notEqual(late.posture, early.posture);
  assert.deepEqual(read(0.75, [], undefined, beneath), late);
});
