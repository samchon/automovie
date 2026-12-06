import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanFloorRestHeight } from "../../floor-support/prepareHumanFloorRestHeight";
import { prepareLowest } from "./prepareLowest";

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 1.6, z: 0 },
  yaw: 0,
  pitch: -30,
  roll: 0,
  joints: { spine: [30, 0, 0], leftUpperLeg: [60, 0, 0], rightUpperLeg: [60, 0, 0] },
  limbs: {},
};

test("reads the body's lowest point as the root's height less its rest height", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const lowest: number = prepareLowest(body)(POSTURE);
  assert.equal(lowest, POSTURE.root.y - prepareHumanFloorRestHeight(body)(POSTURE));
  // Raising the root raises the lowest point by as much.
  assert.ok(
    Math.abs(prepareLowest(body)({ ...POSTURE, root: { x: 0, y: 2.6, z: 0 } }) - (lowest + 1)) <= 1e-9,
  );
});
