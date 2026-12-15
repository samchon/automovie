import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPreparedJoint } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanGloveJointBounds } from "./prepareHumanGloveJointBounds";

function stopTrack(
  bone: IAutoMovieMotionHumanPreparedJoint["bone"],
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
): IAutoMovieMotionHumanPreparedJoint {
  return prepareHumanJointTrack({
    start: 0,
    end: 1,
    bone,
    blend: "replace",
    angles: [
      { type: "stop", time: 0, value: from },
      { type: "stop", time: 1, value: to },
    ],
  });
}

describe("prepareHumanGloveJointBounds", () => {
  test("certifies interior-ROM joint spans and rejects out-of-range endpoints or wide uncertified swing-twist sweeps", async () => {
    const body = await humanFixtureBody("m-average");

    const validFinger = prepareHumanGloveJointBounds(body, [
      stopTrack("leftIndexProximal", { x: 20, y: 0, z: 0 }, { x: 45, y: 0, z: 0 }),
    ]);
    assert.equal(validFinger(0, 1), true);

    const invalidFinger = prepareHumanGloveJointBounds(body, [
      stopTrack("leftIndexProximal", { x: -80, y: 0, z: 0 }, { x: 30, y: 0, z: 0 }),
    ]);
    assert.equal(invalidFinger(0, 1), false);
    const blocked: string[] = [];
    assert.equal(invalidFinger(0, 1, true,
      (bone: IAutoMovieMotionHumanPreparedJoint["bone"]): void => { blocked.push(bone); },
    ), false);
    assert.deepEqual(blocked, ["leftIndexProximal"]);

    const wideShoulder = prepareHumanGloveJointBounds(body, [
      stopTrack("leftUpperArm", { x: 5, y: 10, z: -5 }, { x: 95, y: 65, z: 45 }),
    ]);
    // Full [0, 1] sweep exceeds conservative ball bound, whereas a narrow interior slice is certified.
    assert.equal(wideShoulder(0, 1), false);
    assert.equal(wideShoulder(0.49, 0.5), true);
  });
});
