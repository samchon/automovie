import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mirrorHumanPose } from "../bone-symmetry/mirrorHumanPose";
import { prepareReadHumanLimbSeed } from "./prepareReadHumanLimbSeed";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

test("reads a left limb's seed as the right limb's seed of the mirrored pose", async () => {
  const body = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 }, yaw: 0, pitch: 0, roll: 0,
    joints: { leftUpperArm: [40, 20, 10], leftLowerArm: [60, 0, 0], leftUpperLeg: [30, 5, 0], leftLowerLeg: [50, 0, 0] },
    limbs: {},
  };
  const pose = prepareResolveHumanPosture(body)(posture).pose;
  const mirrored = mirrorHumanPose(pose);
  for (const [left, right] of [["leftArm", "rightArm"], ["leftLeg", "rightLeg"]] as const) {
    const a = prepareReadHumanLimbSeed(body, left)(pose);
    const b = prepareReadHumanLimbSeed(body, right)(mirrored);
    assert.ok(a !== null && b !== null);
    assert.equal(a.branch, b.branch);
    assert.ok(Math.abs(a.swivel - b.swivel) < 1e-9, left);
  }
});
