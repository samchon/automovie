import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { CRAWL_MAX_TRUNK_PITCH } from "./CRAWL_MAX_TRUNK_PITCH";
import { crawlPitch } from "./crawlPitch";

describe("crawlPitch", () => {
  const template: IAutoMovieMotionHumanPosture = { root: { x: 0, y: 0, z: 0 }, yaw: 30, pitch: 0, roll: 0, joints: {}, limbs: {} };
  const hips: IAutoMovieVector3 = { x: 0.2, y: 0.6, z: -0.4 };

  test("tips the trunk about the hips until the shoulders come down to the requested height", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const shoulderY of [0.95, 0.7, 0.6]) {
      const { pitch, bones } = crawlPitch(body, hips, shoulderY, template);
      assert.ok(pitch > 0 && pitch < CRAWL_MAX_TRUNK_PITCH, `${shoulderY}`);
      const shoulders: number =
        (bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition.y +
          bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition.y) /
        2;
      assert.ok(Math.abs(shoulders - shoulderY) <= 1e-4, `${shoulderY}: ${shoulders}`);
    }
  });

  test("tips further for lower shoulders", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const high: number = crawlPitch(body, hips, 0.9, template).pitch;
    const low: number = crawlPitch(body, hips, 0.65, template).pitch;
    assert.ok(low > high);
  });
});
