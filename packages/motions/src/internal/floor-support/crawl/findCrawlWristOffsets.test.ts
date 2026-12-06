import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { findCrawlWristOffsets } from "./findCrawlWristOffsets";
import { humanFrameForward } from "./humanFrameForward";

describe("findCrawlWristOffsets", () => {
  function standing(yaw: number): IAutoMovieMotionHumanPosture {
    return { root: { x: 0, y: 1, z: 0 }, yaw, pitch: 0, roll: 0, joints: {}, limbs: {} };
  }

  test("stands each wrist above its flat palm, the two sides mirrored across the heading", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const wrists = findCrawlWristOffsets(body, standing(0), humanFrameForward(0));
    assert.ok(wrists.left.y > 0);
    assert.ok(Math.abs(wrists.left.y - wrists.right.y) <= 1e-9);
    assert.ok(Math.abs(wrists.left.z - wrists.right.z) <= 1e-9);
    assert.ok(Math.abs(wrists.left.x + wrists.right.x) <= 1e-9);
  });

  test("reads the same offsets in the heading's own frame at any heading", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const ahead = findCrawlWristOffsets(body, standing(0), humanFrameForward(0));
    const turned = findCrawlWristOffsets(body, standing(60), humanFrameForward(60));
    for (const side of ["left", "right"] as const)
      assert.ok(
        Math.hypot(ahead[side].x - turned[side].x, ahead[side].y - turned[side].y, ahead[side].z - turned[side].z) <= 1e-9,
        side,
      );
  });
});
