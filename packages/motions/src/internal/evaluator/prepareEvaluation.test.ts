import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { preparedMotion } from "../../../../../test/src/support/motions/preparedMotion";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IHumanEvaluated } from "./IHumanEvaluated";
import { prepareEvaluation } from "./prepareEvaluation";
import type { Sample } from "./Sample";

describe("prepareEvaluation", () => {
  test("evaluates degree-1 joint polynomials without mutating beneath or aliasing samples", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const motion = preparedMotion.of([
      {
        type: "joint",
        bone: "head",
        start: 0,
        end: 1,
        blend: "replace",
        angles: {
          times: [0, 1],
          width: 3,
          degree: 1,
          coefficients: [4, 8, -2, 4, 0, 0],
        },
      },
    ]);
    const beneath: IAutoMovieMotionHumanPosture = {
      root: { x: 2, y: 0, z: 3 },
      yaw: 15,
      pitch: 0,
      roll: 0,
      joints: { head: [1, 0, 0], leftLowerArm: [34, 0, 0] },
      limbs: {},
    };
    const sample: Sample = prepareEvaluation(body, motion, true);
    const late: IHumanEvaluated = sample(0.75, [], undefined, beneath);
    const early: IHumanEvaluated = sample(0.25, [], undefined, beneath);

    // 4 + 8 * 0.75 = 10, -2 + 4 * 0.75 = 1; at 0.25 s: 6 and -1.
    assert.ok(Math.abs(late.posture.joints.head![0] - 10) <= 1e-12);
    assert.ok(Math.abs(late.posture.joints.head![1] - 1) <= 1e-12);
    assert.ok(Math.abs(early.posture.joints.head![0] - 6) <= 1e-12);
    assert.ok(Math.abs(early.posture.joints.head![1] - -1) <= 1e-12);
    assert.deepEqual(late.posture.joints.leftLowerArm, [34, 0, 0]);
    assert.deepEqual(beneath.joints, { head: [1, 0, 0], leftLowerArm: [34, 0, 0] });
    assert.deepEqual(late.closed, []);
    assert.notEqual(late.closed, early.closed);
    assert.notEqual(late.posture, early.posture);
  });
});
