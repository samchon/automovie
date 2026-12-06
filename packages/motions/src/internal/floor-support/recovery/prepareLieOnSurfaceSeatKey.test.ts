import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareLieOnSurfaceSeatKey } from "./prepareLieOnSurfaceSeatKey";

describe("prepareLieOnSurfaceSeatKey", () => {
  test("plants a sole whose shank reaches the floor, leaning the shank so its vertical drop is the seat's height", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { ankleHeight, shank } = body.measure;
    const floor: number = 0.1;
    const key = prepareLieOnSurfaceSeatKey(body)(floor + ankleHeight + 0.5 * shank, floor);
    assert.equal(key.planted, true);
    const knee: number = key.pose.joints.leftLowerLeg![0];
    // A shank tipped `lean` from vertical drops cos(lean) of its length, and the knee flexes the rest of a right angle.
    const lean: number = 90 - knee;
    assert.ok(Math.abs(Math.cos((lean * Math.PI) / 180) - 0.5) <= 1e-12);
    assert.ok(Math.abs(key.pose.joints.leftFoot![0] + lean) <= 1e-12);
    assert.deepEqual(key.pose.joints.rightLowerLeg, key.pose.joints.leftLowerLeg);
    assert.deepEqual(key.pose.joints.rightFoot, key.pose.joints.leftFoot);
  });

  test("hangs the feet free, the shanks vertical, when the seat stands higher than a shank above the floor", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { ankleHeight, shank } = body.measure;
    const key = prepareLieOnSurfaceSeatKey(body)(ankleHeight + 1.5 * shank, 0);
    assert.equal(key.planted, false);
    assert.equal(key.pose.joints.leftLowerLeg![0], 90);
    assert.ok(key.pose.joints.leftFoot![0] === 0);
  });

  test("folds the shank flat under a seat on the floor, the knee bent back by the lean past vertical", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { ankleHeight, shank } = body.measure;
    const key = prepareLieOnSurfaceSeatKey(body)(0, ankleHeight + 2 * shank);
    assert.equal(key.planted, true);
    assert.ok(Math.abs(key.pose.joints.leftLowerLeg![0] - -90) <= 1e-12);
  });
});
