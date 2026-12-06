import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCrawlTrunkPosture } from "./prepareCrawlTrunkPosture";

describe("prepareCrawlTrunkPosture", () => {
  test("pitches the trunk and flexes the neck by the same share of their full angles", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const posed = prepareCrawlTrunkPosture(body, 25)(70, -40, 0.5, 0);
    assert.equal(posed.yaw, 25);
    assert.equal(posed.pitch, 35);
    assert.equal(posed.roll, 0);
    assert.deepEqual(posed.joints.neck, [-20, 0, 0]);
    assert.deepEqual(posed.root, { x: 0, y: 0, z: 0 });
  });

  test("counter-turns the spine and chest by the pelvis's hike, so the shoulders keep facing the floor", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const hike of [-12, 0.5, 20]) {
      const joints = prepareCrawlTrunkPosture(body, 0)(70, -40, 1, hike).joints;
      assert.equal(joints.hips![2], hike);
      assert.ok(Math.abs(joints.hips![2] + joints.spine![2] + joints.chest![2]) <= 1e-12, `${hike}`);
      assert.ok(Math.abs(joints.chest![2]) >= Math.abs(joints.spine![2]), `${hike}`);
    }
  });

  test("keeps the body's relaxed angles on every bone it does not set", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const joints = prepareCrawlTrunkPosture(body, 0)(70, -40, 1, 0).joints;
    for (const [bone, angles] of Object.entries(body.relaxed))
      if (!["neck", "hips", "spine", "chest"].includes(bone))
        assert.deepEqual(joints[bone as keyof typeof joints], angles, bone);
  });
});
